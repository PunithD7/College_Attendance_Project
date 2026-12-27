(() => {
  if (window.location.pathname.endsWith('/campusgpt.html')) return;

  const host = document.createElement('div');
  host.id = 'campusgpt-widget';
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <link rel="stylesheet" href="/campusgpt-widget.css">
    <button class="launcher" id="launcher" type="button" aria-expanded="false" aria-controls="panel">
      <span class="sparkle" aria-hidden="true">✦</span><span>Ask CampusGPT</span>
    </button>
    <section class="panel" id="panel" aria-label="CampusGPT quick assistant" hidden>
      <header class="header">
        <span class="mark" aria-hidden="true">V</span>
        <div class="heading"><strong>CampusGPT</strong><small>Vivekananda Institute of Management</small></div>
        <button class="close" id="close" type="button" aria-label="Close assistant">×</button>
      </header>
      <div class="thread" id="thread" aria-live="polite">
        <div class="welcome" id="welcome">
          <strong>How can I help?</strong>
          <p>Ask about VIM, its programmes, campus, or student resources.</p>
          <button class="suggestion" type="button" data-question="Tell me about Vivekananda Institute of Management.">Tell me about VIM</button>
          <button class="suggestion" type="button" data-question="What programmes does VIM list?">Explore programmes</button>
        </div>
      </div>
      <div class="footnote" id="footnote">Verify current admissions, fees, and schedules with the college office.</div>
      <form class="composer" id="composer">
        <label class="visually-hidden" for="prompt">Ask CampusGPT</label>
        <textarea id="prompt" rows="1" maxlength="4000" placeholder="Ask a question…" required></textarea>
        <button id="send" type="submit" aria-label="Send message">↑</button>
      </form>
      <a class="full-link" href="/campusgpt.html">Open full CampusGPT ↗</a>
    </section>`;

  const $ = selector => root.querySelector(selector);
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const messagesKey = 'campusgpt_quick_messages_v1';
  let messages = [];
  let busy = false;
  let abortController = null;

  try {
    const stored = localStorage.getItem(messagesKey);
    const parsed = stored === null ? [] : JSON.parse(stored);
    messages = Array.isArray(parsed) ? parsed.filter(message =>
      message && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string'
    ).slice(-20).map(message => {
      if (message.role === 'assistant' &&
          (message.content.includes('GEMINI_API_KEY') || message.content.includes('OPENAI_API_KEY'))) {
        return {
          ...message,
          content: 'CampusGPT is not connected yet. Add OPENROUTER_API_KEY to backend/.env and restart the server.'
        };
      }
      return message;
    }) : [];
  } catch (error) {
    console.error('Could not read CampusGPT quick-chat history:', error);
  }

  function saveMessages() {
    try {
      localStorage.setItem(messagesKey, JSON.stringify(messages.slice(-20)));
    } catch (error) {
      console.error('Could not save CampusGPT quick-chat history:', error);
      $('#footnote').textContent = 'Browser storage is unavailable; this quick-chat history may not be saved.';
    }
  }

  function render() {
    const welcome = $('#welcome');
    const bubbles = messages.map(message => `
      <div class="message ${message.role === 'user' ? 'user' : 'assistant'}">${escapeHtml(message.content)}</div>`
    ).join('');
    $('#thread').innerHTML = `${welcome.outerHTML}${bubbles}`;
    $('#thread').scrollTop = $('#thread').scrollHeight;
  }

  function addMessage(role, content) {
    messages.push({ role, content });
    messages = messages.slice(-20);
    saveMessages();
    render();
  }

  async function sendMessage(raw) {
    const question = raw.trim();
    if (!question || busy) return;
    const history = messages.filter(message => message.role !== 'error').slice(-10)
      .map(message => ({ role: message.role === 'assistant' ? 'model' : 'user', content: message.content }));
    addMessage('user', question);
    $('#prompt').value = '';
    $('#send').textContent = '■';
    $('#send').setAttribute('aria-label', 'Stop response');
    busy = true;
    abortController = new AbortController();
    try {
      const response = await fetch('/api/campusgpt/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history, knowledge: [] }),
        signal: abortController.signal
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('The server returned an unreadable response. Please try again.');
      }
      if (!response.ok) throw new Error(data.error || `CampusGPT request failed (${response.status}).`);
      if (typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error('CampusGPT returned an empty response. Please try again.');
      }
      addMessage('assistant', data.answer);
    } catch (error) {
      addMessage('assistant', error.name === 'AbortError' ? 'Response stopped.' : error.message || 'CampusGPT could not complete the request.');
    } finally {
      busy = false;
      abortController = null;
      $('#send').textContent = '↑';
      $('#send').setAttribute('aria-label', 'Send message');
    }
  }

  function setOpen(open) {
    $('#panel').hidden = !open;
    $('#launcher').setAttribute('aria-expanded', String(open));
    $('#launcher').classList.toggle('active', open);
    if (open) $('#prompt').focus();
    else $('#launcher').focus();
  }

  $('#launcher').addEventListener('click', () => setOpen($('#panel').hidden));
  $('#close').addEventListener('click', () => setOpen(false));
  $('#composer').addEventListener('submit', event => {
    event.preventDefault();
    if (busy) abortController?.abort();
    else sendMessage($('#prompt').value);
  });
  $('#prompt').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      $('#composer').requestSubmit();
    }
  });
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-question]');
    if (button) sendMessage(button.dataset.question);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#panel').hidden) setOpen(false);
  });

  render();
})();
