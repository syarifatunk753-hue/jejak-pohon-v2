import { APP_CONFIG } from '../config.js';
import { login as loginRequest, register as registerRequest, isAbortError } from '../data/story-api.js';
import { setSession } from '../store/session.js';
import { consumeFlash, setFlash } from '../utils/flash.js';

const ICONS = {
  leaf: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19c0-8 5.5-13 14-14 .5 8.5-4.5 14-13 14"/><path d="M5 19c3-4.5 6.5-7.5 10.5-9.5"/></svg>`,
  eye: `<svg class="icon-eye" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/><path class="icon-eye__slash" d="M4 4l16 16"/></svg>`,
  arrow: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h12M11 5l5 5-5 5"/></svg>`,
  check: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.6 3.6 7.4-8"/></svg>`,
};

const COPY = {
  login: {
    eyebrow: 'Selamat datang kembali',
    title: 'Masuk dan lanjutkan cerita',
    lead: 'Akunmu menyimpan cerita yang kamu bagikan. Masuk untuk memuat katalog komunitas dari Story API dan menerbitkan cerita baru.',
    submit: 'Masuk ke akun',
    submitBusy: 'Memeriksa akun…',
    switchText: 'Belum punya akun?',
    switchLabel: 'Daftar sekarang',
    switchHref: '#/register',
  },
  register: {
    eyebrow: 'Bergabung dengan Jejak Pohon',
    title: 'Mulai tinggalkan jejak di peta',
    lead: 'Buat akun untuk berbagi cerita tentang pohon dan sudut rindang favoritmu. Butuh kurang dari satu menit.',
    submit: 'Buat akun',
    submitBusy: 'Membuat akun…',
    switchText: 'Sudah punya akun?',
    switchLabel: 'Masuk di sini',
    switchHref: '#/login',
  },
};

function fieldMarkup({
  id,
  name,
  label,
  type = 'text',
  autocomplete = 'off',
  inputmode = '',
  placeholder = '',
  minlength = null,
  maxlength = null,
  help = '',
  passwordToggle = false,
}) {
  const describedBy = [help ? `${id}-help` : '', `${id}-error`].filter(Boolean).join(' ');
  const attributes = [
    `id="${id}"`,
    `name="${name}"`,
    `type="${type}"`,
    `autocomplete="${autocomplete}"`,
    inputmode ? `inputmode="${inputmode}"` : '',
    placeholder ? `placeholder="${placeholder}"` : '',
    minlength ? `minlength="${minlength}"` : '',
    maxlength ? `maxlength="${maxlength}"` : '',
    'required',
    `aria-describedby="${describedBy}"`,
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="field">
      <label for="${id}">${label}</label>
      <div class="input-shell${passwordToggle ? ' input-shell--action' : ''}">
        <input ${attributes} />
        ${
          passwordToggle
            ? `<button type="button" class="password-toggle" data-password-toggle="${id}" aria-controls="${id}" aria-pressed="false" aria-label="Tampilkan ${label.toLowerCase()}">${ICONS.eye}</button>`
            : ''
        }
      </div>
      ${help ? `<p class="field__hint" id="${id}-help">${help}</p>` : ''}
      <p class="field__error" id="${id}-error" aria-live="polite"></p>
    </div>`;
}

function buildFields(mode) {
  if (mode === 'login') {
    return `
      ${fieldMarkup({
        id: 'login-email',
        name: 'email',
        label: 'Email',
        type: 'email',
        autocomplete: 'email',
        inputmode: 'email',
        placeholder: 'nama@email.com',
        maxlength: 120,
      })}
      ${fieldMarkup({
        id: 'login-password',
        name: 'password',
        label: 'Kata sandi',
        type: 'password',
        autocomplete: 'current-password',
        placeholder: 'Masukkan kata sandimu',
        maxlength: 128,
        passwordToggle: true,
      })}`;
  }

  return `
    ${fieldMarkup({
      id: 'register-name',
      name: 'name',
      label: 'Nama lengkap',
      autocomplete: 'name',
      placeholder: 'Contoh: Rani Puspita',
      minlength: 2,
      maxlength: 60,
    })}
    ${fieldMarkup({
      id: 'register-email',
      name: 'email',
      label: 'Email',
      type: 'email',
      autocomplete: 'email',
      inputmode: 'email',
      placeholder: 'nama@email.com',
      maxlength: 120,
    })}
    ${fieldMarkup({
      id: 'register-password',
      name: 'password',
      label: 'Kata sandi',
      type: 'password',
      autocomplete: 'new-password',
      placeholder: 'Minimal 8 karakter',
      help: 'Gunakan minimal 8 karakter agar akunmu aman.',
      minlength: 8,
      maxlength: 128,
      passwordToggle: true,
    })}
    ${fieldMarkup({
      id: 'register-confirm',
      name: 'confirmPassword',
      label: 'Ulangi kata sandi',
      type: 'password',
      autocomplete: 'new-password',
      placeholder: 'Ketik ulang kata sandi',
      maxlength: 128,
      passwordToggle: true,
    })}`;
}

function buildMarkup(mode) {
  const copy = COPY[mode];
  const isLogin = mode === 'login';

  return `
    <section class="auth-page" data-view aria-labelledby="auth-title">
      <div class="container">
        <div class="auth-card">
          <aside class="auth-art" aria-label="Tentang Jejak Pohon">
            <div class="auth-art__glow" aria-hidden="true"></div>
            <p class="auth-art__kicker">${ICONS.leaf}<span>Jejak Pohon</span></p>
            <figure class="auth-art__figure">
              <img
                src="${APP_CONFIG.fallbackImageUrl}"
                alt="Ilustrasi pohon rindang berdaun lebat dengan matahari sore di atas bukit hijau"
                width="1200"
                height="800"
              />
              <figcaption>Catatan lapangan &middot; Bandung</figcaption>
            </figure>
            <blockquote class="auth-art__quote">
              <p>&ldquo;Pohon terbaik bukan hanya yang paling tinggi, melainkan yang paling lama memberi keteduhan.&rdquo;</p>
              <footer>Catatan warga Jejak Pohon</footer>
            </blockquote>
            <ul class="auth-art__points">
              <li>${ICONS.check}<span>Terhubung ke Story API Jejak Pohon</span></li>
              <li>${ICONS.check}<span>Cerita tersimpan rapi di akunmu</span></li>
              <li>${ICONS.check}<span>Tanpa akun pun tetap bisa menjelajah</span></li>
            </ul>
          </aside>

          <div class="auth-panel">
            <p class="eyebrow">${copy.eyebrow}</p>
            <h1 id="auth-title">${copy.title}</h1>
            <p class="auth-lead">${copy.lead}</p>

            <div class="form-status form-status--success" id="auth-flash" role="status" hidden></div>
            <div class="form-status form-status--error" id="auth-status" role="alert" tabindex="-1" hidden></div>

            <form id="auth-form" class="auth-form" method="post" action="#/${mode}" novalidate aria-describedby="auth-api-note">
              ${buildFields(mode)}
              <button class="btn btn--primary btn--lg auth-submit" type="submit" id="auth-submit">
                <span class="btn__label" id="auth-submit-label">${copy.submit}</span>
                <span class="spinner" aria-hidden="true" hidden></span>
              </button>
              <p class="sr-only" id="auth-progress" role="status" aria-live="polite"></p>
            </form>

            <p class="auth-switch">${copy.switchText} <a href="${copy.switchHref}">${copy.switchLabel}</a></p>

            <div class="auth-guest">
              <span>Ingin melihat-lihat dulu?</span>
              <a class="text-link" href="#/">Jelajahi katalog tanpa akun ${ICONS.arrow}</a>
            </div>

            <p class="auth-api-note" id="auth-api-note">
              Akun dikelola melalui Story API. Jejak Pohon tidak pernah menyimpan kata sandimu di perangkat.
              ${isLogin ? '' : ' Setelah mendaftar, kamu akan otomatis masuk ke beranda.'}
            </p>
          </div>
        </div>
      </div>
    </section>`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function createAuthView(mode, { navigate, showToast }) {
  const isLogin = mode === 'login';
  const copy = COPY[mode];
  let controller = null;
  let disposed = false;
  let submitting = false;

  function mount(container) {
    container.innerHTML = buildMarkup(mode);

    const form = container.querySelector('#auth-form');
    const statusEl = container.querySelector('#auth-status');
    const flashEl = container.querySelector('#auth-flash');
    const progressEl = container.querySelector('#auth-progress');
    const submitButton = container.querySelector('#auth-submit');
    const submitLabel = container.querySelector('#auth-submit-label');

    const fields = isLogin
      ? {
          email: container.querySelector('#login-email'),
          password: container.querySelector('#login-password'),
        }
      : {
          name: container.querySelector('#register-name'),
          email: container.querySelector('#register-email'),
          password: container.querySelector('#register-password'),
          confirmPassword: container.querySelector('#register-confirm'),
        };

    const flash = consumeFlash();
    if (flash?.message) {
      flashEl.textContent = flash.message;
      flashEl.hidden = false;
    }

    const setStatus = (type, message) => {
      statusEl.classList.toggle('form-status--error', type === 'error');
      statusEl.classList.toggle('form-status--info', type === 'info');
      statusEl.textContent = message;
      statusEl.hidden = false;
    };

    const clearStatus = () => {
      statusEl.hidden = true;
      statusEl.textContent = '';
    };

    const setFieldError = (input, message) => {
      const errorEl = container.querySelector(`#${input.id}-error`);
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = message;
      } else {
        input.removeAttribute('aria-invalid');
        if (errorEl) errorEl.textContent = '';
      }
    };

    const validate = () => {
      const errors = [];
      const email = fields.email.value.trim();
      const password = fields.password.value;

      if (!isLogin) {
        const name = fields.name.value.trim();
        if (!name) {
          errors.push([fields.name, 'Nama lengkap wajib diisi.']);
        } else if (name.length < 2) {
          errors.push([fields.name, 'Nama minimal 2 karakter.']);
        } else if (name.length > 60) {
          errors.push([fields.name, 'Nama maksimal 60 karakter.']);
        }
      }

      if (!email) {
        errors.push([fields.email, 'Email wajib diisi.']);
      } else if (!EMAIL_PATTERN.test(email)) {
        errors.push([fields.email, 'Masukkan alamat email yang valid, contoh: nama@email.com.']);
      }

      if (!password) {
        errors.push([fields.password, 'Kata sandi wajib diisi.']);
      } else if (!isLogin && password.length < 8) {
        errors.push([fields.password, 'Kata sandi minimal 8 karakter.']);
      }

      if (!isLogin) {
        const confirm = fields.confirmPassword.value;
        if (!confirm) {
          errors.push([fields.confirmPassword, 'Ulangi kata sandi untuk memastikan tidak ada salah ketik.']);
        } else if (confirm !== password) {
          errors.push([fields.confirmPassword, 'Kata sandi belum sama. Ketik ulang kata sandi yang sama.']);
        }
      }

      Object.values(fields).forEach((input) => setFieldError(input, ''));
      errors.forEach(([input, message]) => setFieldError(input, message));
      return errors;
    };

    const setBusy = (busy) => {
      submitting = busy;
      submitButton.disabled = busy;
      submitButton.classList.toggle('is-loading', busy);
      submitButton.setAttribute('aria-busy', String(busy));
      const spinner = submitButton.querySelector('.spinner');
      if (spinner) spinner.hidden = !busy;
      submitLabel.textContent = busy ? copy.submitBusy : copy.submit;
      form.setAttribute('aria-busy', String(busy));
      Object.values(fields).forEach((input) => {
        input.readOnly = busy;
      });
    };

    const handleTogglePassword = (event) => {
      const button = event.target.closest('[data-password-toggle]');
      if (!button) return;
      const input = container.querySelector(`#${button.dataset.passwordToggle}`);
      if (!input) return;
      const willShow = input.type === 'password';
      input.type = willShow ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(willShow));
      const label = container.querySelector(`label[for="${input.id}"]`)?.textContent?.trim() ?? 'kata sandi';
      button.setAttribute('aria-label', `${willShow ? 'Sembunyikan' : 'Tampilkan'} ${label.toLowerCase()}`);
    };

    const handleInput = (event) => {
      const input = event.target;
      if (input?.id && container.contains(input)) {
        if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, '');
        if (!statusEl.hidden) clearStatus();
      }
    };

    const handleSubmit = async (event) => {
      event.preventDefault();
      if (submitting) return;

      clearStatus();
      if (!flashEl.hidden) flashEl.hidden = true;

      const errors = validate();
      if (errors.length > 0) {
        setStatus('error', `Periksa kembali ${errors.length} isian yang ditandai, lalu coba lagi.`);
        errors[0][0].focus();
        return;
      }

      const payload = {
        email: fields.email.value.trim(),
        password: fields.password.value,
      };
      if (!isLogin) payload.name = fields.name.value.trim();

      controller = new AbortController();
      setBusy(true);
      progressEl.textContent = isLogin ? 'Memeriksa akunmu…' : 'Membuat akun baru…';

      try {
        if (isLogin) {
          const session = await loginRequest({ ...payload, signal: controller.signal });
          if (disposed) return;
          setSession(session);
          showToast(`Selamat datang, ${session.name}!`);
          navigate('/', { replace: true });
          return;
        }

        await registerRequest({ ...payload, signal: controller.signal });
        if (disposed) return;

        progressEl.textContent = 'Akun berhasil dibuat. Sedang masuk ke akunmu…';
        try {
          const session = await loginRequest({ ...payload, signal: controller.signal });
          if (disposed) return;
          setSession(session);
          showToast(`Akun dibuat. Selamat datang, ${session.name}!`);
          navigate('/', { replace: true });
        } catch (loginError) {
          if (isAbortError(loginError) || disposed) return;
          setFlash({
            type: 'success',
            message: 'Akun berhasil dibuat. Silakan masuk dengan email dan kata sandimu.',
          });
          navigate('/login', { replace: true });
        }
      } catch (error) {
        if (isAbortError(error) || disposed) return;
        setBusy(false);
        progressEl.textContent = '';
        setStatus(
          'error',
          error?.message || 'Terjadi kendala saat menghubungi server. Periksa koneksi lalu coba lagi.',
        );
        statusEl.focus();
      }
    };

    form.addEventListener('submit', handleSubmit);
    form.addEventListener('input', handleInput);
    form.addEventListener('click', handleTogglePassword);
  }

  function destroy() {
    disposed = true;
    controller?.abort();
  }

  return { mount, destroy };
}
