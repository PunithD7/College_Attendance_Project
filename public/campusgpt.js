(() => {
  const storageKeys = {
    conversations: 'campusgpt_conversations_v3',
    knowledge: 'campusgpt_knowledge_v3'
  };
  const defaults = [
    {
      id: 'vim-about',
      title: 'About Vivekananda Institute of Management',
      source: 'About VIM page',
      text: 'Vivekananda Institute of Management (VIM) was established in 2013–14 under Janatha Education Society. The college website describes VIM as affiliated with Bengaluru City University and AICTE accredited. VIM focuses on management and computer applications education, academic development, industry preparedness, discipline, placements, critical thinking, and student mentoring.'
    },
    {
      id: 'vim-programmes',
      title: 'Programmes listed by VIM',
      source: 'Academics page',
      text: 'The college website lists BBA (Bachelor of Business Administration), BCA (Bachelor of Computer Applications), and MBA (Master of Business Administration), as well as language studies. Check with the college for current programme availability, eligibility, admission dates, and fees.'
    },
    {
      id: 'vim-campus',
      title: 'Campus facilities and student life',
      source: 'About VIM and Why Choose VIM pages',
      text: 'The college website lists smart ICT-enabled classrooms, computer labs, an e-library, a placement cell, and sports and cultural activities. The site describes placement support and corporate connects.'
    },
    {
      id: 'vim-contact',
      title: 'VIM location and contact',
      source: 'Contact Us page',
      text: 'Vivekananda Institute of Management is listed at 2H54+P39, Rajajinagar, Bengaluru, Karnataka 560055. The published contact details are 9513953480 and director@vimjes.edu.in.'
    }
  ];
  const suggestions = [
    ['🎓', 'Courses and programmes', 'What programmes does VIM list?'],
    ['🏫', 'About the college', 'Tell me about Vivekananda Institute of Management.'],
    ['📍', 'Campus and contact', 'Where is the college and how can I contact the office?'],
    ['🗓️', 'Admissions and fees', 'Where can I confirm admission dates and course fees?']
  ];
  const $ = selector => document.querySelector(selector);
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);

  function readStored(key, fallback) {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? fallback : JSON.parse(stored);
    } catch (error) {
      console.error(`Could not read CampusGPT browser storage (${key}):`, error);
      $('#statusMessage').textContent = 'Browser storage is unavailable; saved conversations may not be available.';
      return fallback;
    }
  }

  const storedConversations = readStored(storageKeys.conversations, []);
  const storedKnowledge = readStored(storageKeys.knowledge, null);
  const state = {
    conversations: Array.isArray(storedConversations) ? storedConversations.filter(conversation =>
      conversation && typeof conversation.id === 'string' && typeof conversation.title === 'string' &&
      Array.isArray(conversation.messages)
    ) : [],
    knowledge: Array.isArray(storedKnowledge) ? storedKnowledge.filter(entry =>
      entry && typeof entry.id === 'string' && typeof entry.title === 'string' &&
      typeof entry.source === 'string' && typeof entry.text === 'string'
    ) : defaults,
    currentId: null,
    busy: false,
    abortController: null,
    model: 'google/gemini-3.8-flash',
    configured: false
  };
  state.currentId = [...state.conversations]
    .sort((first, second) => second.updatedAt - first.updatedAt)[0]?.id || null;

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save CampusGPT browser storage (${key}):`, error);
      $('#statusMessage').textContent = 'Browser storage is full or unavailable. Remove saved entries or clear some browser data before continuing.';
      return false;
    }
  }

  let migratedProviderErrors = false;
  for (const conversation of state.conversations) {
    for (const message of conversation.messages) {
      if (message.role !== 'assistant') continue;
      for (const property of ['content', 'error']) {
        if (typeof message[property] === 'string' &&
            (message[property].includes('GEMINI_API_KEY') || message[property].includes('OPENAI_API_KEY'))) {
          message[property] = 'CampusGPT is not connected yet. Add OPENROUTER_API_KEY to backend/.env and restart the server.';
          migratedProviderErrors = true;
        }
      }
    }
  }
  if (migratedProviderErrors) save(storageKeys.conversations, state.conversations);

  function currentConversation() {
    return state.conversations.find(conversation => conversation.id === state.currentId) || null;
  }

  function createConversation(title) {
    const conversation = {
      id: `chat_${crypto.randomUUID()}`,
      title: title.length > 48 ? `${title.slice(0, 48)}…` : title,
      updatedAt: Date.now(),
      messages: []
    };
    state.conversations.push(conversation);
    state.currentId = conversation.id;
    return conversation;
  }

  function renderHistory() {
    const search = $('#searchChats').value.trim().toLowerCase();
    const conversations = state.conversations
      .filter(conversation => !search ||
        conversation.title.toLowerCase().includes(search) ||
        conversation.messages.some(message => String(message.content || '').toLowerCase().includes(search)))
      .sort((first, second) => second.updatedAt - first.updatedAt);
    if (!conversations.length) {
      $('#history').innerHTML = '<div class="cg-empty-history">No conversations yet</div>';
      return;
    }
    $('#history').innerHTML = conversations.map(conversation => `
      <div class="cg-history-item ${conversation.id === state.currentId ? 'active' : ''}">
        <button class="cg-history-open" type="button" data-open="${escapeHtml(conversation.id)}" title="${escapeHtml(conversation.title)}">${escapeHtml(conversation.title)}</button>
        <button class="cg-delete-chat" type="button" data-delete="${escapeHtml(conversation.id)}" aria-label="Delete ${escapeHtml(conversation.title)}" title="Delete conversation">×</button>
      </div>`).join('');
  }

  function renderWelcome() {
    $('#chatArea').innerHTML = `
      <div class="cg-welcome">
        <div class="cg-welcome-icon" aria-hidden="true">✦</div>
        <h1>How can I help you<br>with <em>your college?</em></h1>
        <p>Ask about Vivekananda Institute of Management, its programmes, campus facilities, or student resources. For fees, admission dates, and current policies, CampusGPT will point you to verified college sources.</p>
        <div class="cg-suggestions">${suggestions.map((suggestion, index) => `
          <button class="cg-suggestion" type="button" data-suggestion="${index}">
            <span class="cg-suggestion-icon" aria-hidden="true">${suggestion[0]}</span>
            <span><strong>${suggestion[1]}</strong><small>${suggestion[2]}</small></span>
          </button>`).join('')}
        </div>
      </div>`;
  }

  function renderConversation() {
    const conversation = currentConversation();
    if (!conversation?.messages.length) {
      renderWelcome();
      return;
    }
    $('#chatArea').innerHTML = conversation.messages.map((message, index) => {
      const user = message.role === 'user';
      const actions = !user && !message.pending && message.content
        ? `<div class="cg-message-actions"><button type="button" data-copy="${index}">Copy</button><button type="button" data-regenerate="${index}">Regenerate</button></div>`
        : '';
      const sources = !user && message.sources?.length
        ? `<div class="cg-answer-sources"><strong>Reference entries</strong>${message.sources.map(source =>
          `<span>${escapeHtml(source.title)}${source.source ? ` · ${escapeHtml(source.source)}` : ''}</span>`
        ).join('')}</div>`
        : '';
      const content = message.error
        ? `<div class="cg-message-error">${escapeHtml(message.error)}<div class="cg-message-actions"><button type="button" data-retry="${index}">Try again</button></div></div>`
        : `<div class="${message.pending ? 'cg-thinking' : ''}">${escapeHtml(message.content || (message.pending ? 'Thinking…' : ''))}${sources}${actions}</div>`;
      return `<article class="cg-message ${user ? 'user' : 'assistant'}" data-message="${index}">
        ${user ? '' : '<span class="cg-avatar" aria-hidden="true">V</span>'}
        <div class="cg-message-body">${content}</div>
      </article>`;
    }).join('');
    $('#chatScroll').scrollTop = $('#chatScroll').scrollHeight;
  }

  function renderAll() {
    renderHistory();
    renderConversation();
  }

  function setBusy(busy) {
    state.busy = busy;
    $('#send').textContent = busy ? '■' : '↑';
    $('#send').setAttribute('aria-label', busy ? 'Stop response' : 'Send message');
    $('#send').disabled = busy ? false : !$('#prompt').value.trim();
  }

  function resizePrompt() {
    const prompt = $('#prompt');
    prompt.style.height = 'auto';
    prompt.style.height = `${Math.min(prompt.scrollHeight, 150)}px`;
    $('#charCount').textContent = `${prompt.value.length}/4000`;
    if (!state.busy) $('#send').disabled = !prompt.value.trim();
  }

  function tokenize(text) {
    return (text.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(word => word.length > 2);
  }

  function retrieveKnowledge(question) {
    const words = new Set(tokenize(question));
    return state.knowledge.map(entry => {
      const terms = tokenize(`${entry.title} ${entry.text}`);
      const score = terms.reduce((sum, word) => sum + Number(words.has(word)), 0) / Math.sqrt(terms.length + 1);
      return { entry, score };
    }).filter(result => result.score > 0).sort((first, second) => second.score - first.score).slice(0, 5)
      .map(result => result.entry);
  }

  async function generateAnswer(conversation, assistantIndex) {
    const assistantMessage = conversation.messages[assistantIndex];
    const questionMessage = conversation.messages[assistantIndex - 1];
    if (!assistantMessage || questionMessage?.role !== 'user') return;
    const knowledge = retrieveKnowledge(questionMessage.content);
    const history = conversation.messages.slice(0, assistantIndex - 1)
      .filter(message => !message.pending && !message.error && ['user', 'assistant'].includes(message.role))
      .slice(-10)
      .map(message => ({ role: message.role === 'assistant' ? 'model' : 'user', content: message.content }));
    assistantMessage.pending = true;
    assistantMessage.error = '';
    assistantMessage.content = '';
    assistantMessage.sources = knowledge.map(({ title, source }) => ({ title, source }));
    state.abortController = new AbortController();
    setBusy(true);
    renderConversation();

    try {
      const response = await fetch('/api/campusgpt/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionMessage.content,
          history,
          knowledge: knowledge.map(({ title, source, text }) => ({ title, source, text }))
        }),
        signal: state.abortController.signal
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
      assistantMessage.content = data.answer;
      assistantMessage.sources = Array.isArray(data.sources) ? data.sources : assistantMessage.sources;
    } catch (error) {
      if (error.name === 'AbortError') {
        assistantMessage.content = 'Response stopped.';
        assistantMessage.sources = [];
      } else {
        assistantMessage.error = error.message || 'CampusGPT could not complete the request.';
      }
    } finally {
      assistantMessage.pending = false;
      state.abortController = null;
      conversation.updatedAt = Date.now();
      save(storageKeys.conversations, state.conversations);
      setBusy(false);
      renderAll();
    }
  }

  async function sendMessage(raw) {
    const text = raw.trim();
    if (!text || state.busy) return;
    const conversation = currentConversation() || createConversation(text);
    conversation.messages.push({ role: 'user', content: text }, { role: 'assistant', content: '', pending: true });
    conversation.updatedAt = Date.now();
    save(storageKeys.conversations, state.conversations);
    $('#prompt').value = '';
    resizePrompt();
    renderAll();
    await generateAnswer(conversation, conversation.messages.length - 1);
  }

  function renderKnowledge() {
    if (!state.knowledge.length) {
      $('#knowledgeList').innerHTML = '<p class="cg-dialog-intro">No reference entries yet. Add information copied from an official college source.</p>';
      return;
    }
    $('#knowledgeList').innerHTML = state.knowledge.map(entry => `
      <article class="cg-knowledge-entry">
        <strong>${escapeHtml(entry.title)}</strong>
        <div class="cg-knowledge-source">${escapeHtml(entry.source || 'No source listed')}</div>
        <p>${escapeHtml(entry.text)}</p>
        <button type="button" data-remove-kb="${escapeHtml(entry.id)}">Remove entry</button>
      </article>`).join('');
  }

  async function refreshConnectionStatus() {
    try {
      const response = await fetch('/api/campusgpt/status');
      if (!response.ok) throw new Error(`Status check failed (${response.status}).`);
      const data = await response.json();
      state.configured = Boolean(data.configured);
      state.model = data.model || state.model;
      const provider = data.provider || 'OpenRouter (Google Gemini)';
      const dotClass = state.configured ? 'ready' : 'error';
      $('#statusDot').className = `cg-status-dot ${dotClass}`;
      $('#connectionStatus').textContent = state.configured ? `${provider} configured · ${state.model}` : 'OpenRouter setup required';
      $('#settingsStatusDot').className = `cg-status-dot ${dotClass}`;
      $('#settingsConnection').textContent = state.configured ? 'OpenRouter API key configured on server' : 'OpenRouter API key not configured';
      $('#settingsModel').textContent = `Model: ${state.model}`;
      if (!state.configured) {
        $('#statusMessage').textContent = 'AI chat needs an OpenRouter API key in backend/.env. Open AI connection for setup instructions.';
      }
    } catch (error) {
      console.error('Could not check CampusGPT connection:', error);
      $('#statusDot').className = 'cg-status-dot error';
      $('#connectionStatus').textContent = 'Backend unavailable';
      $('#settingsStatusDot').className = 'cg-status-dot error';
      $('#settingsConnection').textContent = 'Could not reach the CampusGPT backend';
      $('#settingsModel').textContent = 'Start or restart the local backend and try again.';
    }
  }

  $('#newChat').addEventListener('click', () => {
    if (state.busy) state.abortController?.abort();
    state.currentId = null;
    renderAll();
    $('#prompt').focus();
    $('#app').classList.remove('sidebar-open');
  });
  $('#searchChats').addEventListener('input', renderHistory);
  $('#prompt').addEventListener('input', resizePrompt);
  $('#prompt').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      $('#composer').requestSubmit();
    }
  });
  $('#composer').addEventListener('submit', event => {
    event.preventDefault();
    if (state.busy) state.abortController?.abort();
    else sendMessage($('#prompt').value);
  });
  $('#toggleSidebar').addEventListener('click', event => {
    event.stopPropagation();
    $('#app').classList.toggle('sidebar-open');
  });
  $('.cg-main').addEventListener('click', () => $('#app').classList.remove('sidebar-open'));
  $('#openSettings').addEventListener('click', () => {
    $('#apiTestStatus').textContent = '';
    $('#settingsDialog').showModal();
    $('#app').classList.remove('sidebar-open');
  });
  $('#openKnowledge').addEventListener('click', () => {
    renderKnowledge();
    $('#knowledgeMessage').textContent = '';
    $('#knowledgeDialog').showModal();
    $('#app').classList.remove('sidebar-open');
  });
  $('#collegeInfo').addEventListener('click', () => {
    $('#collegeDialog').showModal();
    $('#app').classList.remove('sidebar-open');
  });
  document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => $(`#${button.dataset.close}`).close());
  });
  $('#testConnection').addEventListener('click', async () => {
    const button = $('#testConnection');
    const status = $('#apiTestStatus');
    button.disabled = true;
    status.textContent = 'Testing OpenRouter connection…';
    try {
      const response = await fetch('/api/campusgpt/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Connection test failed (${response.status}).`);
      status.textContent = `✓ Connected to ${data.model}.`;
      await refreshConnectionStatus();
    } catch (error) {
      status.textContent = error.message || 'Connection test failed.';
    } finally {
      button.disabled = false;
    }
  });
  $('#knowledgeForm').addEventListener('submit', event => {
    event.preventDefault();
    const title = $('#kbTitle').value.trim();
    const source = $('#kbSource').value.trim();
    const text = $('#kbText').value.trim();
    if (!title || !text) {
      $('#knowledgeMessage').textContent = 'Add a title and verified content before saving.';
      return;
    }
    state.knowledge.unshift({ id: `kb_${crypto.randomUUID()}`, title, source, text, createdAt: Date.now() });
    save(storageKeys.knowledge, state.knowledge);
    $('#knowledgeForm').reset();
    $('#knowledgeMessage').textContent = 'Reference added to this browser.';
    renderKnowledge();
  });
  document.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.open) {
      state.currentId = button.dataset.open;
      renderAll();
      $('#app').classList.remove('sidebar-open');
    } else if (button.dataset.delete) {
      const conversation = state.conversations.find(item => item.id === button.dataset.delete);
      if (conversation && window.confirm(`Delete "${conversation.title}"?`)) {
        state.conversations = state.conversations.filter(item => item.id !== conversation.id);
        if (state.currentId === conversation.id) state.currentId = null;
        save(storageKeys.conversations, state.conversations);
        renderAll();
      }
    } else if (button.dataset.suggestion !== undefined) {
      const suggestion = suggestions[Number(button.dataset.suggestion)];
      if (suggestion) sendMessage(suggestion[2]);
    } else if (button.dataset.removeKb) {
      if (window.confirm('Remove this knowledge entry?')) {
        state.knowledge = state.knowledge.filter(entry => entry.id !== button.dataset.removeKb);
        save(storageKeys.knowledge, state.knowledge);
        renderKnowledge();
      }
    } else if (button.dataset.copy !== undefined) {
      const message = currentConversation()?.messages[Number(button.dataset.copy)];
      if (message) {
        try {
          await navigator.clipboard.writeText(message.content);
          button.textContent = 'Copied';
        } catch (error) {
          console.error('Could not copy CampusGPT response:', error);
          $('#statusMessage').textContent = 'Copy was blocked by the browser. Select and copy the answer manually.';
        }
      }
    } else if (button.dataset.retry !== undefined || button.dataset.regenerate !== undefined) {
      if (state.busy) return;
      const conversation = currentConversation();
      const index = Number(button.dataset.retry ?? button.dataset.regenerate);
      if (conversation && index > 0) await generateAnswer(conversation, index);
    }
  });

  renderAll();
  resizePrompt();
  refreshConnectionStatus();
})();
