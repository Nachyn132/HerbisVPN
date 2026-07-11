const plans = [
  {name:'3 дня', desc:'Попробовать сервис', price:60, discount:'', featured:false, duration:'3 дня', durationDays:3, devices:'1 устройство', speed:'До 50 Мбит/с', features:['Все локации','Поддержка в чате']},
  {name:'Неделя', desc:'Для короткой поездки', price:150, discount:'', featured:false, duration:'7 дней', durationDays:7, devices:'2 устройства', speed:'До 80 Мбит/с', features:['Все локации','Поддержка в чате']},
  {name:'Месяц', desc:'Оптимальный выбор', price:200, discount:'', featured:true, duration:'30 дней', durationDays:30, devices:'3 устройства', speed:'До 150 Мбит/с', features:['Все локации','Приоритетная скорость','Поддержка 24/7']},
  {name:'2 месяца', desc:'Для регулярного использования', price:380, discount:'−5%', featured:false, duration:'60 дней', durationDays:60, devices:'3 устройства', speed:'До 150 Мбит/с', features:['Все локации','Приоритетная скорость','Поддержка 24/7']},
  {name:'3 месяца', desc:'Выгоднее при долгом использовании', price:520, discount:'−13%', featured:false, duration:'90 дней', durationDays:90, devices:'5 устройств', speed:'До 200 Мбит/с', features:['Все локации','Приоритетная скорость','Поддержка 24/7','Резервные серверы']},
  {name:'Год', desc:'Максимальная выгода', price:1800, discount:'−25%', featured:false, duration:'365 дней', durationDays:365, devices:'5 устройств', speed:'До 200 Мбит/с', features:['Все локации','Приоритетная скорость','Поддержка 24/7','Резервные серверы']},
];

// Купленные пользователем подписки
let mySubscriptions = [
  { name:'Месяц', price:200, link:'vpn://config?server=fi-01&token=sr8291kd', purchasedAt: Date.now() - 5*86400000, durationDays: 30, status:'active' }
];

let userBalance = 1240;
let pendingTransfer = false;
let pendingAuthType = null;

// ===== ОБЪЯВЛЕНИЯ (промокоды, ссылки на телеграм и т.д.) =====
// Чтобы добавить объявление — допишите объект в этот массив.
// type: 'promo' — промокод с кнопкой копирования и (опционально) сроком действия
// type: 'link'  — карточка со ссылкой (телеграм-канал, бот и т.д.)
const announcements = [
  {
    id: 'promo-july',
    type: 'promo',
    icon: 'fa-tag',
    title: 'Промокод на скидку 20%',
    text: 'Действует при покупке или продлении любого тарифа',
    code: 'JULY20',
    expiresAt: Date.now() + 3 * 86400000 // истекает через 3 дня от текущего момента
  },
  {
    id: 'tg-channel',
    type: 'link',
    icon: 'fa-paper-plane',
    title: 'Наш Telegram-канал',
    text: 'Новости, статус серверов и инструкции по настройке',
    url: 'https://t.me/herbisvpn',
    buttonLabel: 'Подписаться',
    bonus: 50,
    bonusClaimed: false
  },
  {
    id: 'tg-bot',
    type: 'link',
    icon: 'fa-robot',
    title: 'Бот для быстрой покупки',
    text: 'Пополнение баланса и выдача конфига прямо в Telegram',
    url: 'https://t.me/herbisvpn_bot',
    buttonLabel: 'Открыть бота',
    bonus: 50,
    bonusClaimed: false
  }
];

// Закрытые пользователем объявления (в рамках текущей сессии страницы)
const dismissedAnnouncements = new Set();

function renderAnnouncements(){
  const el = document.getElementById('announcements');
  if(!el) return;
  const now = Date.now();
  const visible = announcements.filter(a =>
    !dismissedAnnouncements.has(a.id) && (!a.expiresAt || a.expiresAt > now)
  );
  if(visible.length === 0){ el.innerHTML = ''; return; }

  el.innerHTML = visible.map(a => {
    let action = '';
    let expiry = '';

    if(a.type === 'promo'){
      action = `<div class="promo-code-row">
        <span class="promo-code">${a.code}</span>
        <button class="btn btn-primary btn-sm" onclick="copyPromo('${a.code}')">Скопировать</button>
      </div>`;
      if(a.expiresAt){
        const daysLeft = Math.max(1, Math.ceil((a.expiresAt - now) / 86400000));
        expiry = `<div class="promo-expiry">Осталось ${daysLeft} дн.</div>`;
      }
    } else if(a.type === 'link'){
      if(a.bonus){
        action = a.bonusClaimed
          ? `<div class="promo-claimed"><i class="fas fa-circle-check"></i> Бонус +${a.bonus} ₽ получен</div>`
          : `<button class="btn btn-primary btn-sm" onclick="claimBonus('${a.id}')">${a.buttonLabel || 'Перейти'} <span style="opacity:0.85;">(+${a.bonus} ₽)</span></button>`;
      } else {
        action = `<button class="btn btn-primary btn-sm" onclick="window.open('${a.url}','_blank')">${a.buttonLabel || 'Перейти'}</button>`;
      }
    }

    return `
    <div class="promo-card">
      <button class="promo-close" onclick="dismissAnnouncement('${a.id}')"><i class="fas fa-xmark"></i></button>
      <div class="promo-icon"><i class="fas ${a.icon}"></i></div>
      <div class="promo-body">
        <div class="promo-title">${a.title}</div>
        <div class="promo-text">${a.text}</div>
        ${expiry}
        ${action}
      </div>
    </div>`;
  }).join('');
}

function dismissAnnouncement(id){
  dismissedAnnouncements.add(id);
  renderAnnouncements();
}

function claimBonus(id){
  const ann = announcements.find(a => a.id === id);
  if(!ann) return;

  window.open(ann.url, '_blank');

  if(ann.bonusClaimed) return; // ссылку открыли повторно, бонус уже был начислен раньше

  ann.bonusClaimed = true;
  userBalance += ann.bonus;
  transactions.unshift({
    id: 'bonus-' + id + '-' + Date.now(),
    desc: `Бонус: ${ann.title}`,
    amount: ann.bonus,
    status: 'confirmed',
    date: Date.now()
  });

  updateBalanceUI();
  renderTransactions();
  renderAnnouncements();
  renderFabWidget();
  showToast(`+${ann.bonus} ₽ начислено на баланс!`);
}

// ===== ПЛАВАЮЩИЙ ВИДЖЕТ =====
function toggleFab(){
  document.getElementById('fabPanel')?.classList.toggle('show');
}

function renderFabWidget(){
  const channel = announcements.find(a => a.id === 'tg-channel');
  const bot = announcements.find(a => a.id === 'tg-bot');
  const channelSub = document.getElementById('fabChannelSub');
  const botSub = document.getElementById('fabBotSub');

  if(channel && channelSub){
    channelSub.textContent = channel.bonusClaimed ? 'Бонус получен ✓' : `+${channel.bonus} ₽ за подписку`;
    channelSub.className = 'fab-link-sub' + (channel.bonusClaimed ? ' claimed' : '');
  }
  if(bot && botSub){
    botSub.textContent = bot.bonusClaimed ? 'Бонус получен ✓' : `+${bot.bonus} ₽ за переход`;
    botSub.className = 'fab-link-sub' + (bot.bonusClaimed ? ' claimed' : '');
  }
}

// Закрыть виджет по клику вне панели
document.addEventListener('click', (e) => {
  const widget = document.querySelector('.fab-widget');
  const panel = document.getElementById('fabPanel');
  if(widget && panel && panel.classList.contains('show') && !widget.contains(e.target)){
    panel.classList.remove('show');
  }
});

function copyPromo(code){
  navigator.clipboard.writeText(code).then(() => showToast(`Промокод «${code}» скопирован`));
}

function planCardHTML(p, onClickAttr){
  return `
    <div class="plan ${p.featured ? 'featured' : ''}">
      <div class="plan-top">
        <div>
          ${p.featured ? '<div class="plan-tag">Популярный выбор</div>' : ''}
          <div class="plan-name">${p.name}</div>
          <div class="plan-desc">${p.desc}</div>
        </div>
        <div class="plan-price-block">
          <div class="plan-price">${p.price} ₽</div>
          ${p.discount ? `<div class="plan-discount">${p.discount}</div>` : ''}
        </div>
      </div>
      <div class="plan-specs">
        <div class="spec"><i class="fas fa-calendar"></i>${p.duration}</div>
        <div class="spec"><i class="fas fa-devices"></i>${p.devices}</div>
        <div class="spec"><i class="fas fa-gauge-high"></i>${p.speed}</div>
      </div>
      <ul class="plan-features">${p.features.map(f => `<li><i class="fas fa-check"></i>${f}</li>`).join('')}</ul>
      <button class="btn ${p.featured ? 'btn-primary' : 'btn-ghost'} btn-block" ${onClickAttr}>Выбрать</button>
    </div>`;
}

function renderLandingPlans(){
  const el = document.getElementById('plansGridLanding');
  if(!el) return;
  el.innerHTML = plans.map(p => planCardHTML(p, `onclick="goTo('auth')"`)).join('');
}

function renderDashPlans(){
  const el = document.getElementById('plansGridDash');
  if(!el) return;
  el.innerHTML = plans.map(p => planCardHTML(p, `onclick="buyPlan('${p.name}', ${p.price}, ${p.durationDays})"`)).join('');
}

function statusInfo(sub){
  const daysLeft = sub.durationDays - Math.floor((Date.now() - sub.purchasedAt) / 86400000);
  if(daysLeft <= 0) return {cls:'expired', badge:'badge-expired', label:'Просрочен'};
  if(daysLeft <= 3) return {cls:'expiring', badge:'badge-expiring', label:`Истекает через ${daysLeft} дн.`};
  return {cls:'', badge:'badge-ok', label:`Активен ещё ${daysLeft} дн.`};
}

function renderMySubs(){
  const container = document.getElementById('mySubs');
  if(!container) return;
  if(mySubscriptions.length === 0){
    container.innerHTML = `<div class="empty-hint"><i class="fas fa-box-open"></i>У вас пока нет купленных тарифов<br><br>
      <button class="btn btn-primary btn-sm" onclick="navTo('plans')">Выбрать тариф</button></div>`;
    renderExpiringBanner();
    return;
  }
  container.innerHTML = mySubscriptions.map((s, i) => {
    const info = statusInfo(s);
    return `
    <div class="sub-card ${info.cls}">
      <div class="sub-head">
        <span class="name">${s.name}</span>
        <span class="badge ${info.badge}">${info.label}</span>
      </div>
      <div class="sub-meta">Куплен: ${new Date(s.purchasedAt).toLocaleDateString('ru-RU')} · ${s.price} ₽</div>
      <div class="config-box">${s.link}</div>
      <div class="sub-actions">
        <button class="btn btn-ghost" onclick="copySubLink(${i})"><i class="fas fa-copy"></i> Скопировать</button>
        <button class="btn btn-ghost" onclick="openQr(${i})"><i class="fas fa-qrcode"></i> QR</button>
        <button class="btn btn-primary" onclick="renewSub(${i})"><i class="fas fa-rotate"></i> Продлить</button>
      </div>
    </div>`;
  }).join('');
  renderExpiringBanner();
}

// ===== БАННЕР "ИСТЕКАЕТ ПОДПИСКА" =====
function renderExpiringBanner(){
  const el = document.getElementById('expiringBanner');
  if(!el) return;
  const urgent = mySubscriptions
    .map((s, i) => ({...s, index:i, info: statusInfo(s)}))
    .find(s => s.info.cls === 'expiring' || s.info.cls === 'expired');

  if(!urgent){ el.innerHTML = ''; return; }

  const text = urgent.info.cls === 'expired'
    ? `Тариф «<strong>${urgent.name}</strong>» истёк — доступ отключён`
    : `Тариф «<strong>${urgent.name}</strong>» ${urgent.info.label.toLowerCase()}`;

  el.innerHTML = `
    <div class="banner-warn">
      <i class="fas fa-triangle-exclamation"></i>
      <div class="text">${text}</div>
      <button class="btn btn-primary btn-sm" onclick="renewSub(${urgent.index})">Продлить</button>
    </div>`;
}

// ===== QR-КОД =====
function openQr(index){
  const link = mySubscriptions[index].link;
  const img = document.getElementById('qrImg');
  img.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(link)}`;
  document.getElementById('qrModal').classList.add('show');
}
function closeQr(){
  document.getElementById('qrModal').classList.remove('show');
}

// ===== РЕФЕРАЛЬНАЯ ССЫЛКА =====
function copyRefLink(){
  const input = document.getElementById('refLink');
  navigator.clipboard.writeText(input.value).then(() => showToast('Ссылка скопирована'));
}

// ===== ИСТОРИЯ ОПЕРАЦИЙ =====
let txCounter = 0;
let transactions = [
  { id:'seed-1', desc:'Пополнение баланса', amount: 500, status:'confirmed', date: Date.now() - 5*86400000 },
  { id:'seed-2', desc:'Покупка «Месяц»', amount: -200, status:'confirmed', date: Date.now() - 5*86400000 },
  { id:'seed-3', desc:'Пополнение баланса', amount: 940, status:'confirmed', date: Date.now() - 20*86400000 },
];

function renderTransactions(){
  const el = document.getElementById('txHistory');
  if(!el) return;
  if(transactions.length === 0){
    el.innerHTML = `<div class="empty-hint">Пока нет операций</div>`;
    return;
  }
  el.innerHTML = transactions.map(t => {
    if(t.status === 'pending'){
      return `
      <div class="tx-row">
        <div class="tx-desc">${t.desc}<span class="tx-date">${new Date(t.date).toLocaleDateString('ru-RU')}</span></div>
        <div class="tx-amount pending"><i class="fas fa-hourglass-half"></i> Администратор проверяет</div>
      </div>`;
    }
    return `
    <div class="tx-row">
      <div class="tx-desc">${t.desc}<span class="tx-date">${new Date(t.date).toLocaleDateString('ru-RU')}</span></div>
      <div class="tx-amount ${t.amount > 0 ? 'plus' : 'minus'}">${t.amount > 0 ? '+' : ''}${t.amount} ₽</div>
    </div>`;
  }).join('');
}

// ===== НАВИГАЦИЯ МЕЖДУ СТРАНИЦАМИ (реальные файлы, а не переключение div) =====
function goTo(view){
  const pages = { landing: 'index.html', auth: 'auth.html', dashboard: 'profile.html' };
  if(pages[view]) window.location.href = pages[view];
}

// ===== НАВИГАЦИЯ ВНУТРИ profile.html (вкладки на одной странице) =====
function navTo(page){
  const tab = document.querySelector(`.dash-tab[data-page="${page}"]`);
  const pageEl = document.getElementById('dp-' + page);
  if(!tab || !pageEl) return;
  document.querySelectorAll('.dash-tab').forEach(n => n.classList.remove('active'));
  tab.classList.add('active');
  document.querySelectorAll('.dash-page').forEach(p => p.classList.remove('active'));
  pageEl.classList.add('active');
}

function switchTab(tab){
  const btn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
  const content = document.getElementById('tab-' + tab);
  if(!btn || !content) return;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  content.classList.add('active');
}

// ===== АВТОРИЗАЦИЯ (auth.html) =====
function showAuthForm(type){
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const codeForm = document.getElementById('codeForm');
  if(!loginForm) return;
  loginForm.style.display = type === 'login' ? 'block' : 'none';
  registerForm.style.display = type === 'register' ? 'block' : 'none';
  codeForm.style.display = 'none';
}

function sendCode(type){
  pendingAuthType = type;
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'none';
  document.getElementById('codeForm').style.display = 'block';
  showToast('Код отправлен по СМС');
}

function confirmCode(){
  showToast(pendingAuthType === 'register' ? 'Аккаунт создан' : 'Вход выполнен');
  setTimeout(() => goTo('dashboard'), 500);
}

// ===== БАЛАНС =====
function updateBalanceUI(){
  const balVal = document.getElementById('balVal');
  const balVal2 = document.getElementById('balVal2');
  const pill = document.getElementById('balPill');
  if(balVal) balVal.textContent = userBalance;
  if(balVal2) balVal2.textContent = userBalance;
  if(pill) pill.textContent = userBalance;
}

function handleTransfer(){
  if(pendingTransfer){ showToast('Заявка уже отправлена, ждите'); return; }
  const btn = document.getElementById('transferBtn');
  const status = document.getElementById('transferStatus');
  btn.disabled = true;
  status.classList.add('show');
  pendingTransfer = true;

  const txId = 'tx-' + (++txCounter) + '-' + Date.now();
  transactions.unshift({ id: txId, desc:'Пополнение баланса', amount:null, status:'pending', date: Date.now() });
  renderTransactions();
  showToast('Заявка отправлена');

  setTimeout(() => {
    const amount = Math.floor(Math.random()*400)+100;
    userBalance += amount;
    const tx = transactions.find(t => t.id === txId);
    if(tx){ tx.amount = amount; tx.status = 'confirmed'; tx.date = Date.now(); }
    btn.disabled = false;
    status.classList.remove('show');
    pendingTransfer = false;
    updateBalanceUI();
    renderTransactions();
    showToast(`Подтверждено! +${amount} ₽`);
  }, 4000);
}

// ===== ПОКУПКА / ПРОДЛЕНИЕ ТАРИФОВ =====
function buyPlan(name, price, durationDays){
  if(userBalance < price){ showToast('Недостаточно средств'); navTo('balance'); return; }
  if(!confirm(`Купить «${name}» за ${price} ₽?`)) return;
  userBalance -= price;
  updateBalanceUI();

  mySubscriptions.unshift({
    name, price,
    link: `vpn://config?server=fi-01&token=${Math.random().toString(36).slice(2,10)}`,
    purchasedAt: Date.now(),
    durationDays,
    status: 'active'
  });

  transactions.unshift({ desc:`Покупка «${name}»`, amount: -price, date: Date.now() });

  renderMySubs();
  renderTransactions();
  showToast(`«${name}» куплен!`);
  navTo('overview');
}

function renewSub(index){
  const sub = mySubscriptions[index];
  if(userBalance < sub.price){ showToast('Недостаточно средств для продления'); navTo('balance'); return; }
  if(!confirm(`Продлить «${sub.name}» за ${sub.price} ₽?`)) return;
  userBalance -= sub.price;
  sub.purchasedAt = Date.now();
  transactions.unshift({ desc:`Продление «${sub.name}»`, amount: -sub.price, date: Date.now() });
  updateBalanceUI();
  renderMySubs();
  renderTransactions();
  showToast(`«${sub.name}» продлён`);
}

function copySubLink(index){
  const link = mySubscriptions[index].link;
  navigator.clipboard.writeText(link).then(() => showToast('Ссылка скопирована'));
}

// ===== TOAST =====
function showToast(msg){
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2500);
}

// ===== ИНИЦИАЛИЗАЦИЯ (безопасно для любой страницы) =====
renderLandingPlans();
renderDashPlans();
renderMySubs();
renderTransactions();
renderAnnouncements();
renderFabWidget();
updateBalanceUI();
showAuthForm('login');