(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const config = {
    url: 'https://xmkhuatqfizyuyaelxyf.supabase.co',
    key: 'sb_publishable_yTqcRF8945ew_uLSEsMB_A_HJg2_R77',
    redirect: 'https://zhar-ris-delivery.edgedcourt4.chatgpt.site',
    // Enable only after the respective production sender has been configured and tested.
    smsReady: false,
    emailReady: false
  };
  const dialog = $('#auth-dialog'), form = $('#auth-form'), input = $('#auth-identity');
  const submit = $('#auth-submit'), status = $('#auth-status'), resend = $('#auth-resend');
  let client, method = 'email', pendingPhone = '', busy = false, cooldown = 0, timer;
  function message(text, error = false) {
    status.textContent = text;
    status.classList.toggle('is-error', error);
  }
  function open() {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
  }
  function controls() {
    const unavailable = method === 'phone' && !config.smsReady;
    submit.disabled = busy || unavailable || (!pendingPhone && Date.now() < cooldown) || !client;
    input.disabled = busy || !!pendingPhone || unavailable;
    $('#auth-code').disabled = busy || !pendingPhone;
    document.querySelectorAll('[data-auth-method]').forEach(b => b.disabled = busy);
    $('#auth-back').disabled = busy;
    $('#auth-signout').disabled = busy;
    const seconds = Math.max(0, Math.ceil((cooldown - Date.now()) / 1000));
    resend.disabled = busy || seconds > 0;
    resend.textContent = seconds ? `Отправить ещё раз через ${seconds} с` : 'Отправить ещё раз';
    submit.textContent = busy ? 'Подождите…' : pendingPhone ? 'Подтвердить код' : method === 'email' ? 'Получить ссылку для входа' : unavailable ? 'SMS скоро появятся' : 'Получить код';
  }
  function startCooldown() {
    cooldown = Date.now() + 60000;
    clearInterval(timer);
    timer = setInterval(() => { controls(); if (Date.now() >= cooldown) clearInterval(timer); }, 1000);
  }
  function selectMethod(value) {
    method = value; pendingPhone = ''; form.reset(); message('');
    document.querySelectorAll('[data-auth-method]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.authMethod === method)));
    $('#auth-identity-label').firstChild.textContent = method === 'email' ? 'Электронная почта' : 'Номер телефона с кодом страны';
    input.type = method === 'email' ? 'email' : 'tel';
    input.autocomplete = method === 'email' ? 'email' : 'tel';
    input.placeholder = method === 'email' ? 'you@example.com' : '+7 999 123-45-67';
    input.maxLength = method === 'email' ? 254 : 25;
    $('#auth-code-label').hidden = true;
    $('#auth-code').required = false;
    $('#auth-back').hidden = true; resend.hidden = true;
    $('#auth-notice').hidden = method === 'email' ? config.emailReady : config.smsReady;
    $('#auth-notice').textContent = method === 'email' ? 'Регистрация готовится к запуску. Отправка писем пока доступна только для проверки владельцем сайта.' : 'Вход по SMS пока недоступен: подключаем отправку кодов. Позже здесь можно будет указать номер с кодом страны.';
    $('#auth-explanation').textContent = method === 'email' ? 'Отправим ссылку на почту. Если аккаунта ещё нет, он создастся после подтверждения адреса.' : 'Для входа и регистрации нужен настоящий код из SMS. Доступность зависит от страны и оператора.';
    controls();
  }
  function authError(error) {
    const code = error?.code || '';
    if (code === 'email_address_not_authorized') return 'Отправка писем всем пользователям ещё не подключена. Попробуй после открытия регистрации.';
    if (code === 'otp_expired') return 'Код или ссылка недействительны либо уже использованы. Запроси новые.';
    if (/rate_limit|over_.*rate/.test(code) || error?.status === 429) return 'Слишком много попыток. Подожди несколько минут и попробуй снова.';
    if (/phone_provider_disabled|sms_send_failed/.test(code)) return 'Отправка SMS пока недоступна. Попробуй позднее.';
    if (code === 'email_address_invalid') return 'Проверь адрес электронной почты.';
    if (/fetch|network/i.test(error?.message || '')) return 'Нет связи с сервисом входа. Проверь интернет и попробуй снова.';
    return 'Не удалось выполнить вход. Проверь данные и попробуй позднее.';
  }
  function renderUser(user) {
    $('#auth-guest').hidden = !!user;
    $('#auth-member').hidden = !user;
    $('#auth-title').textContent = user ? 'Твой аккаунт' : 'Привет, это ты?';
    $('#account-trigger').textContent = user ? 'Аккаунт' : 'Войти';
    $('#account-identity').textContent = user?.email || (user?.phone ? '+' + user.phone.replace(/^\+/, '') : '');
    if (user) { form.reset(); pendingPhone = ''; message(''); }
  }
  async function send() {
    if (!client || busy || Date.now() < cooldown || (method === 'phone' && !config.smsReady)) return;
    input.setCustomValidity('');
    const identity = input.value.trim();
    const phone = identity.replace(/[\s()\-]/g, '');
    if (method === 'phone' && !/^\+[1-9]\d{7,14}$/.test(phone)) input.setCustomValidity('Укажи номер с кодом страны, например +7 999 123-45-67');
    if (!form.reportValidity()) return;
    busy = true; controls(); message('');
    try {
      const payload = method === 'email' ? {email: identity, options: {emailRedirectTo: config.redirect, shouldCreateUser: true}} : {phone, options: {shouldCreateUser: true}};
      const {error} = await client.auth.signInWithOtp(payload);
      if (error) throw error;
      startCooldown(); resend.hidden = false;
      if (method === 'phone') {
        pendingPhone = phone; $('#auth-code-label').hidden = false; $('#auth-code').required = true;
        $('#auth-back').hidden = false; message('Код отправлен. Введи 6 цифр из SMS.');
      } else message('Письмо отправлено. Открой ссылку в письме, чтобы подтвердить почту и войти. Проверь также папку «Спам».');
    } catch (error) { message(authError(error), true); }
    finally { busy = false; controls(); if(pendingPhone) $('#auth-code').focus(); }
  }
  $('#account-trigger').addEventListener('click', open);
  document.querySelectorAll('[data-auth-method]').forEach(b => b.addEventListener('click', () => selectMethod(b.dataset.authMethod)));
  input.addEventListener('input', () => input.setCustomValidity(''));
  $('#auth-back').addEventListener('click', () => selectMethod('phone'));
  resend.addEventListener('click', async () => {
    if (Date.now() < cooldown || busy) return;
    const previous = pendingPhone;
    pendingPhone = ''; $('#auth-code').required = false;
    await send();
    if (!pendingPhone && previous) pendingPhone = previous;
    $('#auth-code').required = !!pendingPhone; controls();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!pendingPhone) return send();
    if (busy || !client || !form.reportValidity()) return;
    busy = true; controls(); message('');
    try {
      const {data, error} = await client.auth.verifyOtp({phone: pendingPhone, token: $('#auth-code').value.trim(), type: 'sms'});
      if (error) throw error;
      if (!data.session) throw new Error('No session');
      renderUser(data.user);
    } catch (error) { message(authError(error), true); }
    finally { busy = false; controls(); }
  });
  $('#auth-signout').addEventListener('click', async () => {
    if (!client || busy) return;
    busy = true; controls();
    try {
      const {error} = await client.auth.signOut({scope:'local'});
      if (error) throw error;
      renderUser(null); selectMethod('email'); message('Ты вышел из аккаунта.');
    } catch (error) { message(authError(error), true); }
    finally { busy = false; controls(); }
  });
  try {
    client = window.supabase.createClient(config.url, config.key, {
      auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}
    });
    client.auth.onAuthStateChange((event, session) => {
      renderUser(session?.user || null);
      if (event === 'SIGNED_IN' && /access_token=/.test(location.hash)) open();
    });
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('error')) {
      history.replaceState(null, '', location.pathname + location.search);
      open(); message('Ссылка недействительна или истекла. Запроси новое письмо.', true);
    }
    client.auth.getUser().then(({data, error}) => {
      if (data?.user) renderUser(data.user);
      else if (error && error.name !== 'AuthSessionMissingError') message(authError(error), true);
    }).catch(error => message(authError(error), true));
  } catch { message('Не удалось загрузить сервис входа. Обнови страницу.', true); }
  controls();
})();
