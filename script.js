const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');

if (menuButton && navigation) {
  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Abrir menu' : 'Fechar menu');
    navigation.classList.toggle('is-open', !isOpen);
  });
  navigation.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
      navigation.classList.remove('is-open');
    });
  });
}

const quoteForm = document.querySelector('#quote-form');
if (quoteForm) {
  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!quoteForm.reportValidity()) return;

    const data = new FormData(quoteForm);
    const note = document.querySelector('#form-note');
    const submitButton = quoteForm.querySelector('[type="submit"]');
    const originalButton = submitButton?.innerHTML;
    const payload = {
      nome: data.get('nome'),
      telefone: data.get('telefone'),
      email: data.get('email'),
      servico: data.get('servico'),
      mensagem: data.get('mensagem'),
      website: data.get('website')
    };

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Enviando...';
    }
    if (note) {
      note.dataset.state = 'sending';
      note.textContent = 'Enviando seu pedido com segurança...';
    }

    try {
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) {
        throw new Error(result.message || 'Não foi possível enviar agora. Tente novamente.');
      }
      if (note) {
        note.dataset.state = 'success';
        note.textContent = result.message || 'Pedido enviado com sucesso.';
      }
      quoteForm.reset();
    } catch (error) {
      if (note) {
        note.dataset.state = 'error';
        note.textContent = error.message || 'Não foi possível enviar agora. Tente novamente.';
      }
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = originalButton;
      }
    }
  });
}

const year = document.querySelector('#year');
if (year) year.textContent = String(new Date().getFullYear());
