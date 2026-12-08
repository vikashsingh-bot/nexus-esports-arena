/**
 * =============================================================================
 * PROJECT: Nexus Esports Arena - Online Tournament Registration Platform
 * COURSE:  Project-I (B308), BCA 3rd Semester, Session 2026-27
 * COLLEGE: MMICT&BM, Maharishi Markandeshwar (Deemed to be University)
 * AUTHORS: Avinash Kumar (Roll No: 13250241) & Vikash Singh Maharana (Roll No: 13250566)
 * GUIDE:   Dr. Poonam Singh
 * FILE:    script.js (Client Controller: Filtering, Auto-Fill, Validation, Feedback & Admin)
 * =============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. STATE & CACHED DOM REFERENCES
  // ---------------------------------------------------------------------------
  const state = {
    activeCategory: 'all',
    searchQuery: '',
    tournamentsByKey: {},
    currentPlayerEmail: localStorage.getItem('nexus_player_email') || '',
    currentPlayerName: localStorage.getItem('nexus_player_name') || '',
    selectedDetailsGame: '',
    feedbackRating: 5,
    adminAuthenticated: false,
    adminTab: 'registrations',
    adminSearch: '',
    adminData: { registrations: [], players: [], tournaments: [], feedback: [] }
  };

  // Filter & Search Elements
  const filterButtons = document.querySelectorAll('.filter-pill, .filter-btn');
  const tournamentCards = document.querySelectorAll('.shelf-card, .tournament-card');
  const tournamentSearch = document.getElementById('tournamentSearch');
  const visibleCountSpan = document.getElementById('visibleCount');
  const emptySearchState = document.getElementById('emptySearchState');
  const resetFilterBtn = document.getElementById('resetFilterBtn');
  const backendSyncBadge = document.getElementById('backendSyncBadge');

  // Hero Stats
  const statTourneys = document.getElementById('statTourneys');
  const statEnrolled = document.getElementById('statEnrolled');
  const statPrize = document.getElementById('statPrize');

  // Card Action Buttons
  const cardRegisterButtons = document.querySelectorAll('.btn-card-register');
  const cardInfoButtons = document.querySelectorAll('.btn-card-info');

  // Registration Form Elements
  const registrationForm = document.getElementById('registrationForm');
  const playerNameInput = document.getElementById('player_name');
  const emailInput = document.getElementById('email');
  const teamNameInput = document.getElementById('team_name');
  const gameSelect = document.getElementById('game');
  const submitBtn = document.getElementById('submitBtn');
  const formCard = document.getElementById('formCard');
  const formAlert = document.getElementById('formAlert');
  const nameError = document.getElementById('nameError');
  const emailError = document.getElementById('emailError');
  const gameError = document.getElementById('gameError');

  // Leaderboard & Recent Feed
  const leaderboardBody = document.getElementById('leaderboardBody');
  const leaderboardGameFilter = document.getElementById('leaderboardGameFilter');
  const recentFeedList = document.getElementById('recentFeedList');
  const refreshFeedBtn = document.getElementById('refreshFeedBtn');

  // Feedback System Elements
  const feedbackForm = document.getElementById('feedbackForm');
  const fbNameInput = document.getElementById('fb_name');
  const fbEmailInput = document.getElementById('fb_email');
  const fbCategorySelect = document.getElementById('fb_category');
  const fbMessageInput = document.getElementById('fb_message');
  const feedbackSubmitBtn = document.getElementById('feedbackSubmitBtn');
  const feedbackAlert = document.getElementById('feedbackAlert');
  const starRatingInput = document.getElementById('starRatingInput');
  const ratingValueText = document.getElementById('ratingValueText');
  const feedbackList = document.getElementById('feedbackList');
  const avgRatingVal = document.getElementById('avgRatingVal');
  const totalFeedbackCount = document.getElementById('totalFeedbackCount');

  // Confirmation Modal
  const confirmModal = document.getElementById('confirmModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalOkBtn = document.getElementById('modalOkBtn');
  const modalRegId = document.getElementById('modalRegId');
  const modalPlayerName = document.getElementById('modalPlayerName');
  const modalTeamRow = document.getElementById('modalTeamRow');
  const modalTeamName = document.getElementById('modalTeamName');
  const modalEmail = document.getElementById('modalEmail');
  const modalGame = document.getElementById('modalGame');

  // Player Login / Passes Modal
  const loginBtn = document.getElementById('loginBtn');
  const loginBtnLabel = document.getElementById('loginBtnLabel');
  const loginModal = document.getElementById('loginModal');
  const loginCloseBtn = document.getElementById('loginCloseBtn');
  const loginForm = document.getElementById('loginForm');
  const loginEmailInput = document.getElementById('loginEmailInput');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const loginAlert = document.getElementById('loginAlert');
  const playerPassesSection = document.getElementById('playerPassesSection');
  const activePlayerDisplay = document.getElementById('activePlayerDisplay');
  const playerPassesList = document.getElementById('playerPassesList');
  const logoutBtn = document.getElementById('logoutBtn');

  // Tournament Details Modal
  const detailsModal = document.getElementById('detailsModal');
  const detailsCloseBtn = document.getElementById('detailsCloseBtn');
  const detailsImg = document.getElementById('detailsImg');
  const detailsGenre = document.getElementById('detailsGenre');
  const detailsTitle = document.getElementById('detailsTitle');
  const detailsSubtitle = document.getElementById('detailsSubtitle');
  const detailsFormat = document.getElementById('detailsFormat');
  const detailsPrize = document.getElementById('detailsPrize');
  const detailsDate = document.getElementById('detailsDate');
  const detailsSlots = document.getElementById('detailsSlots');
  const detailsRegisterBtn = document.getElementById('detailsRegisterBtn');

  // Admin Console Modal
  const adminBtn = document.getElementById('adminBtn');
  const adminBtnLabel = document.getElementById('adminBtnLabel');
  const adminModal = document.getElementById('adminModal');
  const adminCloseBtn = document.getElementById('adminCloseBtn');
  const adminLoginView = document.getElementById('adminLoginView');
  const adminConsoleView = document.getElementById('adminConsoleView');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminEmailInput = document.getElementById('adminEmailInput');
  const adminPasswordInput = document.getElementById('adminPasswordInput');
  const adminLoginAlert = document.getElementById('adminLoginAlert');
  const adminLoginSubmitBtn = document.getElementById('adminLoginSubmitBtn');
  const adminSignedInAs = document.getElementById('adminSignedInAs');
  const adminRefreshBtn = document.getElementById('adminRefreshBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');
  const adminActionAlert = document.getElementById('adminActionAlert');
  const adminSearchInput = document.getElementById('adminSearchInput');
  const adminTabs = document.querySelectorAll('.admin-tab');
  const adminTableContainer = document.getElementById('adminTableContainer');
  const kpiRegs = document.getElementById('kpiRegs');
  const kpiUsers = document.getElementById('kpiUsers');
  const kpiTourneys = document.getElementById('kpiTourneys');
  const kpiFeedback = document.getElementById('kpiFeedback');

  // Mobile Menu
  const mobileToggle = document.getElementById('mobileToggle');
  const navMenu = document.getElementById('navMenu');

  // ---------------------------------------------------------------------------
  // 2. HELPERS
  // ---------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInr(num) {
    return '₹' + Number(num || 0).toLocaleString('en-IN');
  }

  function formatTimestamp(ts) {
    if (!ts) return 'Just now';
    const parsed = new Date(ts.includes('T') ? ts : ts.replace(' ', 'T') + 'Z');
    if (Number.isNaN(parsed.getTime())) return ts;
    const diffMin = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 60000));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  function renderStars(rating) {
    const r = Math.max(1, Math.min(5, Number(rating) || 5));
    return '★'.repeat(r) + '☆'.repeat(5 - r);
  }

  function showAlertBox(el, message, type) {
    if (!el) return;
    el.innerHTML = `<i class="fa-solid fa-${type === 'error' ? 'triangle-exclamation' : 'circle-check'}"></i> ${escapeHtml(message)}`;
    el.className = `form-alert alert-${type}`;
    el.style.display = 'flex';
  }

  // ---------------------------------------------------------------------------
  // 3. CATEGORY FILTERING & LIVE SEARCH (FR2, T2, T3)
  // ---------------------------------------------------------------------------
  function applyFilters() {
    let matchCount = 0;
    const q = state.searchQuery.trim().toLowerCase();

    tournamentCards.forEach(card => {
      const cardCategory = card.getAttribute('data-category') || '';
      const cardTitle = (card.querySelector('.card-game-title')?.textContent || '').toLowerCase();
      const cardSub = (card.querySelector('.card-event-name')?.textContent || '').toLowerCase();

      const matchesCategory = state.activeCategory === 'all' || cardCategory === state.activeCategory;
      const matchesSearch = !q || cardTitle.includes(q) || cardSub.includes(q);

      if (matchesCategory && matchesSearch) {
        card.classList.remove('is-hidden');
        card.classList.add('is-visible');
        matchCount++;
      } else {
        card.classList.remove('is-visible');
        card.classList.add('is-hidden');
      }
    });

    if (visibleCountSpan) visibleCountSpan.textContent = matchCount;
    if (emptySearchState) emptySearchState.style.display = matchCount === 0 ? 'block' : 'none';
  }

  function setupCategoryFiltering() {
    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        filterButtons.forEach(btn => {
          btn.classList.remove('active');
          btn.setAttribute('aria-selected', 'false');
        });
        button.classList.add('active');
        button.setAttribute('aria-selected', 'true');
        state.activeCategory = button.getAttribute('data-filter') || 'all';
        applyFilters();
      });
    });

    if (tournamentSearch) {
      tournamentSearch.addEventListener('input', () => {
        state.searchQuery = tournamentSearch.value;
        applyFilters();
      });
    }

    if (resetFilterBtn) {
      resetFilterBtn.addEventListener('click', () => {
        state.activeCategory = 'all';
        state.searchQuery = '';
        if (tournamentSearch) tournamentSearch.value = '';
        filterButtons.forEach(btn => {
          const isAll = btn.getAttribute('data-filter') === 'all';
          btn.classList.toggle('active', isAll);
          btn.setAttribute('aria-selected', isAll ? 'true' : 'false');
        });
        applyFilters();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 4. 1-CLICK PRE-FILL & SMOOTH SCROLL (FR4, T4)
  // ---------------------------------------------------------------------------
  function prefillAndScrollToForm(selectedGame) {
    if (!selectedGame || !gameSelect) return;

    gameSelect.value = selectedGame;
    clearFieldError(gameSelect, gameError);

    if (state.currentPlayerEmail && emailInput && !emailInput.value.trim()) {
      emailInput.value = state.currentPlayerEmail;
    }
    if (state.currentPlayerName && playerNameInput && !playerNameInput.value.trim()) {
      playerNameInput.value = state.currentPlayerName;
    }

    if (formCard) {
      formCard.classList.add('highlight-pulse');
      setTimeout(() => formCard.classList.remove('highlight-pulse'), 1800);
    }

    const registrationSection = document.getElementById('registration');
    if (registrationSection) {
      registrationSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    setTimeout(() => {
      if (playerNameInput && !playerNameInput.value.trim()) {
        playerNameInput.focus();
      } else if (emailInput && !emailInput.value.trim()) {
        emailInput.focus();
      }
    }, 500);
  }

  function setupCardRegisterTriggers() {
    cardRegisterButtons.forEach(button => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        prefillAndScrollToForm(button.getAttribute('data-game'));
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 5. CLIENT-SIDE VALIDATION (FR5, T5, T6)
  // ---------------------------------------------------------------------------
  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  function validatePlayerName() {
    const val = playerNameInput.value.trim();
    if (!val) {
      showFieldError(playerNameInput, nameError, 'Player Name is required.');
      return false;
    }
    if (val.length < 2) {
      showFieldError(playerNameInput, nameError, 'Name must be at least 2 characters long.');
      return false;
    }
    if (val.length > 100) {
      showFieldError(playerNameInput, nameError, 'Name cannot exceed 100 characters.');
      return false;
    }
    clearFieldError(playerNameInput, nameError);
    return true;
  }

  function validateEmail() {
    const val = emailInput.value.trim();
    if (!val) {
      showFieldError(emailInput, emailError, 'Email address is required.');
      return false;
    }
    if (!EMAIL_REGEX.test(val)) {
      showFieldError(emailInput, emailError, 'Please enter a valid email (e.g., student@mmdu.edu).');
      return false;
    }
    clearFieldError(emailInput, emailError);
    return true;
  }

  function validateGame() {
    const val = gameSelect.value;
    if (!val) {
      showFieldError(gameSelect, gameError, 'Please select a tournament game.');
      return false;
    }
    clearFieldError(gameSelect, gameError);
    return true;
  }

  function showFieldError(inputElement, errorElement, message) {
    inputElement.classList.add('is-invalid');
    inputElement.classList.remove('is-valid');
    if (errorElement) {
      errorElement.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(message)}`;
    }
  }

  function clearFieldError(inputElement, errorElement) {
    inputElement.classList.remove('is-invalid');
    inputElement.classList.add('is-valid');
    if (errorElement) {
      errorElement.textContent = '';
    }
  }

  function setupRealtimeValidation() {
    if (!playerNameInput || !emailInput || !gameSelect) return;

    playerNameInput.addEventListener('input', () => {
      if (playerNameInput.classList.contains('is-invalid')) validatePlayerName();
    });
    playerNameInput.addEventListener('blur', validatePlayerName);

    emailInput.addEventListener('input', () => {
      if (emailInput.classList.contains('is-invalid')) validateEmail();
    });
    emailInput.addEventListener('blur', validateEmail);

    gameSelect.addEventListener('change', validateGame);
  }

  // ---------------------------------------------------------------------------
  // 6. BACKEND DATA HYDRATION (TOURNAMENTS, LEADERBOARD, RECENT FEED, FEEDBACK)
  // ---------------------------------------------------------------------------
  async function loadTournamentsData() {
    try {
      const res = await fetch('/api/tournaments');
      if (!res.ok) throw new Error('Backend unavailable');
      const data = await res.json();
      if (!data.success) return;

      data.tournaments.forEach(t => {
        state.tournamentsByKey[t.game_key] = t;

        const slotEl = document.querySelector(`[data-slots="${CSS.escape(t.game_key)}"]`);
        if (slotEl) slotEl.textContent = `${t.registered_count}/${t.max_slots}`;

        const fillEl = document.querySelector(`[data-fill="${CSS.escape(t.game_key)}"]`);
        if (fillEl && t.max_slots > 0) {
          const pct = Math.min(100, Math.round((t.registered_count / t.max_slots) * 100));
          fillEl.style.width = `${pct}%`;
        }

        const badgeEl = document.querySelector(`[data-status-badge="${CSS.escape(t.game_key)}"]`);
        if (badgeEl) {
          badgeEl.textContent = t.status;
          badgeEl.className = `card-status-dot ${t.status === 'LIVE' ? 'status-live' : 'status-open'}`;
        }

        const regBtn = document.querySelector(`.btn-card-register[data-game="${CSS.escape(t.game_key)}"]`);
        if (regBtn) {
          if (t.status === 'CLOSED') {
            regBtn.disabled = true;
            regBtn.textContent = 'Closed';
          } else {
            regBtn.disabled = false;
            regBtn.textContent = 'Register';
          }
        }
      });

      if (data.stats) {
        if (statTourneys) statTourneys.textContent = data.stats.total_tournaments;
        if (statEnrolled) statEnrolled.textContent = data.stats.total_enrolled;
        if (statPrize) statPrize.textContent = formatInr(data.stats.total_prize_pool);
      }

      if (backendSyncBadge) {
        backendSyncBadge.innerHTML = '<i class="fa-solid fa-database"></i> Live DB Sync';
      }
    } catch {
      if (backendSyncBadge) {
        backendSyncBadge.innerHTML = '<i class="fa-solid fa-circle-dot"></i> Offline Preview';
        backendSyncBadge.style.color = '#fbbf24';
      }
    }
  }

  async function loadLeaderboard(gameFilter = 'all') {
    if (!leaderboardBody) return;
    try {
      const res = await fetch(`/api/leaderboard?game=${encodeURIComponent(gameFilter)}`);
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();

      if (!data.leaderboard || data.leaderboard.length === 0) {
        leaderboardBody.innerHTML = '<tr><td colspan="5" class="table-empty">No standings recorded for this game yet.</td></tr>';
        return;
      }

      leaderboardBody.innerHTML = data.leaderboard.map((row, idx) => {
        const rank = idx + 1;
        const rankClass = rank <= 3 ? `rank-${rank}` : '';
        return `
          <tr>
            <td><span class="rank-badge ${rankClass}">#${rank}</span></td>
            <td>
              <strong>${escapeHtml(row.team_or_player)}</strong>
              <span class="team-sub">${escapeHtml(row.college)}</span>
            </td>
            <td>${escapeHtml(row.game)}</td>
            <td>${row.wins}/${row.matches_played}</td>
            <td class="text-right points-cell">${Number(row.points).toLocaleString()}</td>
          </tr>
        `;
      }).join('');
    } catch {
      leaderboardBody.innerHTML = '<tr><td colspan="5" class="table-empty">Start backend server to view live standings.</td></tr>';
    }
  }

  async function loadRecentRegistrations() {
    if (!recentFeedList) return;
    try {
      const res = await fetch('/api/registrations');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();

      if (!data.registrations || data.registrations.length === 0) {
        recentFeedList.innerHTML = '<li class="feed-empty">No entries recorded yet. Be the first to enlist!</li>';
        return;
      }

      recentFeedList.innerHTML = data.registrations.map(item => {
        const teamPart = item.team_name ? ` • ${escapeHtml(item.team_name)}` : '';
        return `
          <li class="feed-item">
            <div class="feed-item-main">
              <span class="feed-player">#${escapeHtml(item.entry_code)} • ${escapeHtml(item.player_name)}</span>
              <span class="feed-meta">${escapeHtml(item.masked_email || '')}${teamPart} • ${formatTimestamp(item.registered_at)}</span>
            </div>
            <span class="feed-game-badge">${escapeHtml(item.game)}</span>
          </li>
        `;
      }).join('');
    } catch {
      recentFeedList.innerHTML = '<li class="feed-empty">Live entries unavailable in offline preview mode.</li>';
    }
  }

  async function loadFeedback() {
    if (!feedbackList) return;
    try {
      const res = await fetch('/api/feedback');
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();

      if (data.stats) {
        if (avgRatingVal) avgRatingVal.textContent = Number(data.stats.average_rating || 0).toFixed(1);
        if (totalFeedbackCount) totalFeedbackCount.textContent = data.stats.total_count || 0;
      }

      if (!data.feedback || data.feedback.length === 0) {
        feedbackList.innerHTML = '<li class="feed-empty">No reviews submitted yet. Share the first review!</li>';
        return;
      }

      feedbackList.innerHTML = data.feedback.map(fb => `
        <li class="feedback-card">
          <div class="feedback-card-top">
            <span class="feedback-author">${escapeHtml(fb.name)}</span>
            <span class="feedback-stars" aria-label="${fb.rating} out of 5 stars">${renderStars(fb.rating)}</span>
          </div>
          <p class="feedback-msg">${escapeHtml(fb.message)}</p>
          <div class="feedback-card-meta">
            <span class="feedback-cat-badge">${escapeHtml(fb.category)}</span>
            <span>${formatTimestamp(fb.created_at)}</span>
          </div>
        </li>
      `).join('');
    } catch {
      feedbackList.innerHTML = '<li class="feed-empty">Feedback unavailable offline.</li>';
    }
  }

  // ---------------------------------------------------------------------------
  // 7. REGISTRATION FORM SUBMISSION (FR6, FR7, FR8, T7)
  // ---------------------------------------------------------------------------
  function setupFormSubmission() {
    if (!registrationForm) return;

    registrationForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (formAlert) {
        formAlert.style.display = 'none';
        formAlert.className = 'form-alert';
      }

      const isNameValid = validatePlayerName();
      const isEmailValid = validateEmail();
      const isGameValid = validateGame();

      if (!isNameValid || !isEmailValid || !isGameValid) {
        if (!isNameValid) playerNameInput.focus();
        else if (!isEmailValid) emailInput.focus();
        else if (!isGameValid) gameSelect.focus();
        showAlertBox(formAlert, 'Please resolve the errors highlighted below before submitting.', 'error');
        return;
      }

      const playerName = playerNameInput.value.trim();
      const email = emailInput.value.trim().toLowerCase();
      const teamName = teamNameInput ? teamNameInput.value.trim() : '';
      const game = gameSelect.value.trim();

      const formData = new URLSearchParams();
      formData.append('player_name', playerName);
      formData.append('email', email);
      formData.append('team_name', teamName);
      formData.append('game', game);

      const originalBtnHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving Entry...';

      try {
        const response = await fetch('RegisterServlet', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
          },
          body: formData.toString()
        });

        const payload = await response.json().catch(() => ({}));

        if (response.ok) {
          setPlayerSession(email, playerName);
          displayConfirmationModal(
            payload.registrationId || `NX-${Math.floor(1000 + Math.random() * 9000)}`,
            payload.playerName || playerName,
            teamName,
            email,
            payload.game || game
          );
          resetFormFields();
          await Promise.all([loadTournamentsData(), loadRecentRegistrations()]);
        } else if (response.status >= 400 && response.status < 500) {
          showAlertBox(formAlert, payload.message || 'Registration could not be completed.', 'error');
        } else {
          throw new Error(payload.message || `HTTP Error ${response.status}`);
        }
      } catch (err) {
        if (window.location.protocol === 'file:') {
          const simulatedId = `NX-${Math.floor(1000 + Math.random() * 9000)}`;
          displayConfirmationModal(simulatedId, playerName, teamName, email, game);
          resetFormFields();
        } else {
          showAlertBox(formAlert, err.message || 'Unable to reach registration server.', 'error');
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    });
  }

  function displayConfirmationModal(id, name, teamName, email, game) {
    const formattedId = String(id).startsWith('#') ? id : `#${id}`;
    if (modalRegId) modalRegId.textContent = formattedId;
    if (modalPlayerName) modalPlayerName.textContent = name;
    if (modalTeamRow && modalTeamName) {
      if (teamName) {
        modalTeamRow.style.display = 'flex';
        modalTeamName.textContent = teamName;
      } else {
        modalTeamRow.style.display = 'none';
      }
    }
    if (modalEmail) modalEmail.textContent = email;
    if (modalGame) modalGame.textContent = game;

    openModal(confirmModal);
  }

  function resetFormFields() {
    if (!registrationForm) return;
    registrationForm.reset();
    [playerNameInput, emailInput, teamNameInput, gameSelect].forEach(el => {
      if (el) el.classList.remove('is-valid', 'is-invalid');
    });
    [nameError, emailError, gameError].forEach(el => {
      if (el) el.textContent = '';
    });
  }

  // ---------------------------------------------------------------------------
  // 8. FEEDBACK FORM & STAR RATING INTERACTION
  // ---------------------------------------------------------------------------
  function setupFeedbackSystem() {
    if (starRatingInput) {
      const starBtns = starRatingInput.querySelectorAll('.star-btn');
      const updateStars = (val) => {
        state.feedbackRating = val;
        starBtns.forEach(btn => {
          const r = Number(btn.getAttribute('data-rating'));
          btn.classList.toggle('active', r <= val);
        });
        if (ratingValueText) ratingValueText.textContent = `${val} / 5`;
      };

      starBtns.forEach(btn => {
        btn.addEventListener('click', () => updateStars(Number(btn.getAttribute('data-rating'))));
      });
    }

    if (!feedbackForm) return;
    feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (feedbackAlert) feedbackAlert.style.display = 'none';

      const name = (fbNameInput?.value || '').trim();
      const email = (fbEmailInput?.value || '').trim().toLowerCase();
      const category = fbCategorySelect?.value || 'Suggestion';
      const message = (fbMessageInput?.value || '').trim();
      const rating = state.feedbackRating;

      if (name.length < 2) {
        return showAlertBox(feedbackAlert, 'Please enter your name (at least 2 characters).', 'error');
      }
      if (!EMAIL_REGEX.test(email)) {
        return showAlertBox(feedbackAlert, 'Please enter a valid email address.', 'error');
      }
      if (message.length < 8) {
        return showAlertBox(feedbackAlert, 'Please enter at least 8 characters of feedback.', 'error');
      }

      const orig = feedbackSubmitBtn.innerHTML;
      feedbackSubmitBtn.disabled = true;
      feedbackSubmitBtn.textContent = 'Submitting...';

      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, category, rating, message })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showAlertBox(feedbackAlert, data.message || 'Unable to submit feedback.', 'error');
        } else {
          showAlertBox(feedbackAlert, data.message, 'success');
          feedbackForm.reset();
          if (starRatingInput) {
            starRatingInput.querySelectorAll('.star-btn').forEach(b => b.classList.add('active'));
            state.feedbackRating = 5;
            if (ratingValueText) ratingValueText.textContent = '5 / 5';
          }
          await loadFeedback();
        }
      } catch {
        showAlertBox(feedbackAlert, 'Server unreachable while submitting feedback.', 'error');
      } finally {
        feedbackSubmitBtn.disabled = false;
        feedbackSubmitBtn.innerHTML = orig;
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 9. TOURNAMENT DETAILS MODAL
  // ---------------------------------------------------------------------------
  function setupDetailsModal() {
    cardInfoButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const gameKey = btn.getAttribute('data-details');
        const card = btn.closest('.shelf-card');
        const tourney = state.tournamentsByKey[gameKey];

        state.selectedDetailsGame = gameKey;

        if (detailsImg) detailsImg.src = tourney?.image_path || card?.querySelector('.card-thumb')?.getAttribute('src') || '';
        if (detailsGenre) detailsGenre.textContent = tourney?.category_label || card?.querySelector('.card-genre-pill')?.textContent || 'Esports';
        if (detailsTitle) detailsTitle.textContent = tourney?.display_title || card?.querySelector('.card-game-title')?.textContent || gameKey;
        if (detailsSubtitle) detailsSubtitle.textContent = tourney?.subtitle || card?.querySelector('.card-event-name')?.textContent || 'Collegiate Championship';
        if (detailsFormat) detailsFormat.textContent = tourney?.format || 'Competitive';
        if (detailsPrize) detailsPrize.textContent = tourney ? formatInr(tourney.prize_pool) : (card?.querySelector('.prize-tag')?.textContent?.trim() || 'TBD');
        if (detailsDate) detailsDate.textContent = tourney?.event_date || (card?.querySelector('.meta-time')?.textContent || 'Upcoming');
        if (detailsSlots) detailsSlots.textContent = tourney ? `${tourney.registered_count} / ${tourney.max_slots}` : (card?.querySelector('.slots-tag')?.textContent || 'Open');

        openModal(detailsModal);
      });
    });

    if (detailsRegisterBtn) {
      detailsRegisterBtn.addEventListener('click', () => {
        closeModal(detailsModal);
        prefillAndScrollToForm(state.selectedDetailsGame);
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 10. PLAYER LOGIN & MY PASSES MODAL
  // ---------------------------------------------------------------------------
  function setPlayerSession(email, playerName) {
    state.currentPlayerEmail = email;
    state.currentPlayerName = playerName;
    localStorage.setItem('nexus_player_email', email);
    localStorage.setItem('nexus_player_name', playerName);
    updateNavbarAuthUI();
  }

  function clearPlayerSession() {
    state.currentPlayerEmail = '';
    state.currentPlayerName = '';
    localStorage.removeItem('nexus_player_email');
    localStorage.removeItem('nexus_player_name');
    updateNavbarAuthUI();
  }

  function updateNavbarAuthUI() {
    if (!loginBtn || !loginBtnLabel) return;
    if (state.currentPlayerEmail) {
      loginBtn.classList.add('is-authenticated');
      loginBtnLabel.textContent = state.currentPlayerName || state.currentPlayerEmail.split('@')[0];
    } else {
      loginBtn.classList.remove('is-authenticated');
      loginBtnLabel.textContent = 'Login';
    }
  }

  async function fetchAndRenderPlayerPasses(email) {
    if (!loginAlert) return;
    loginAlert.style.display = 'none';

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return showAlertBox(loginAlert, data.message || 'Unable to sign in.', 'error');
      }

      setPlayerSession(data.player.email, data.player.playerName);
      if (activePlayerDisplay) activePlayerDisplay.textContent = `${data.player.playerName} (${data.player.email})`;
      if (loginForm) loginForm.style.display = 'none';
      if (playerPassesSection) playerPassesSection.style.display = 'block';

      if (!data.registrations || data.registrations.length === 0) {
        playerPassesList.innerHTML = '<li class="feed-empty">No active tournament passes found for this email yet.</li>';
      } else {
        playerPassesList.innerHTML = data.registrations.map(reg => `
          <li class="pass-item">
            <div class="pass-info">
              <strong>#${escapeHtml(reg.entry_code)} • ${escapeHtml(reg.game)} (${escapeHtml(reg.status || 'VERIFIED')})</strong>
              <span>${escapeHtml(reg.player_name)}${reg.team_name ? ' • ' + escapeHtml(reg.team_name) : ''} • ${formatTimestamp(reg.registered_at)}</span>
            </div>
            <button type="button" class="btn-cancel-pass" data-cancel-id="${reg.id}">Withdraw</button>
          </li>
        `).join('');

        playerPassesList.querySelectorAll('.btn-cancel-pass').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-cancel-id');
            btn.disabled = true;
            btn.textContent = '...';
            try {
              const delRes = await fetch(`/api/registrations/${id}?email=${encodeURIComponent(state.currentPlayerEmail)}`, {
                method: 'DELETE'
              });
              const delData = await delRes.json();
              if (delRes.ok && delData.success) {
                await Promise.all([
                  fetchAndRenderPlayerPasses(state.currentPlayerEmail),
                  loadTournamentsData(),
                  loadRecentRegistrations()
                ]);
              }
            } finally {
              btn.disabled = false;
            }
          });
        });
      }
    } catch {
      showAlertBox(loginAlert, 'Server unreachable. Make sure the backend server is running.', 'error');
    }
  }

  function setupLoginPortal() {
    updateNavbarAuthUI();

    if (loginBtn) {
      loginBtn.addEventListener('click', () => {
        if (loginAlert) loginAlert.style.display = 'none';
        if (state.currentPlayerEmail) {
          fetchAndRenderPlayerPasses(state.currentPlayerEmail);
        } else {
          if (loginForm) loginForm.style.display = 'block';
          if (playerPassesSection) playerPassesSection.style.display = 'none';
        }
        openModal(loginModal);
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = (loginEmailInput?.value || '').trim().toLowerCase();
        if (!EMAIL_REGEX.test(email)) {
          return showAlertBox(loginAlert, 'Please enter a valid email address.', 'error');
        }
        if (loginSubmitBtn) loginSubmitBtn.disabled = true;
        fetchAndRenderPlayerPasses(email).finally(() => {
          if (loginSubmitBtn) loginSubmitBtn.disabled = false;
        });
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        clearPlayerSession();
        if (loginForm) loginForm.style.display = 'block';
        if (playerPassesSection) playerPassesSection.style.display = 'none';
        if (loginEmailInput) loginEmailInput.value = '';
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 11. ADMIN ACCESS & FULL USER MANAGEMENT CONSOLE
  // ---------------------------------------------------------------------------
  async function checkAdminSession() {
    try {
      const res = await fetch('/api/admin/session');
      if (!res.ok) return;
      const data = await res.json();
      state.adminAuthenticated = Boolean(data.authenticated);
      updateAdminNavUI(data.admin);
    } catch {
      // Ignore offline
    }
  }

  function updateAdminNavUI(adminInfo) {
    if (!adminBtn || !adminBtnLabel) return;
    if (state.adminAuthenticated) {
      adminBtn.classList.add('is-admin-active');
      adminBtnLabel.textContent = 'Admin Panel';
      if (adminSignedInAs && adminInfo) {
        adminSignedInAs.textContent = `Signed in as ${adminInfo.displayName} (${adminInfo.email})`;
      }
    } else {
      adminBtn.classList.remove('is-admin-active');
      adminBtnLabel.textContent = 'Admin';
    }
  }

  async function loadAdminOverview() {
    if (!adminTableContainer) return;
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401) {
        state.adminAuthenticated = false;
        updateAdminNavUI();
        showAdminLoginView();
        return;
      }
      const data = await res.json();
      if (!data.success) return;

      state.adminData = data;
      if (kpiRegs) kpiRegs.textContent = data.summary.total_registrations;
      if (kpiUsers) kpiUsers.textContent = data.summary.total_players;
      if (kpiTourneys) kpiTourneys.textContent = data.summary.total_tournaments;
      if (kpiFeedback) kpiFeedback.textContent = data.summary.total_feedback;

      renderAdminActiveTab();
    } catch {
      adminTableContainer.innerHTML = '<p class="table-empty">Failed to load admin overview.</p>';
    }
  }

  function showAdminLoginView() {
    if (adminLoginView) adminLoginView.style.display = 'block';
    if (adminConsoleView) adminConsoleView.style.display = 'none';
  }

  function showAdminConsoleView() {
    if (adminLoginView) adminLoginView.style.display = 'none';
    if (adminConsoleView) adminConsoleView.style.display = 'block';
    loadAdminOverview();
  }

  async function adminApiRequest(url, method, bodyObj = null) {
    if (adminActionAlert) adminActionAlert.style.display = 'none';
    const opts = { method, headers: {} };
    if (bodyObj) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(bodyObj);
    }
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      showAlertBox(adminActionAlert, data.message || 'Operation failed.', 'error');
      return false;
    }
    showAlertBox(adminActionAlert, data.message || 'Updated successfully.', 'success');
    await Promise.all([
      loadAdminOverview(),
      loadTournamentsData(),
      loadRecentRegistrations(),
      loadFeedback()
    ]);
    return true;
  }

  function renderAdminActiveTab() {
    if (!adminTableContainer) return;
    const q = state.adminSearch.trim().toLowerCase();

    // TAB 1: REGISTRATIONS
    if (state.adminTab === 'registrations') {
      const rows = (state.adminData.registrations || []).filter(r =>
        !q ||
        r.entry_code.toLowerCase().includes(q) ||
        r.player_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.team_name || '').toLowerCase().includes(q) ||
        r.game.toLowerCase().includes(q)
      );

      if (rows.length === 0) {
        adminTableContainer.innerHTML = '<p class="table-empty">No registrations found.</p>';
        return;
      }

      adminTableContainer.innerHTML = `
        <table class="arena-table">
          <thead>
            <tr>
              <th>Entry</th>
              <th>Player &amp; Email</th>
              <th>Squad</th>
              <th>Game</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td><strong>#${escapeHtml(r.entry_code)}</strong></td>
                <td>
                  <strong>${escapeHtml(r.player_name)}</strong>
                  <span class="team-sub">${escapeHtml(r.email)}</span>
                </td>
                <td>${escapeHtml(r.team_name || '—')}</td>
                <td>${escapeHtml(r.game)}</td>
                <td>
                  <select class="admin-select-inline" data-reg-status="${r.id}">
                    <option value="VERIFIED" ${r.status === 'VERIFIED' ? 'selected' : ''}>VERIFIED</option>
                    <option value="PENDING" ${r.status === 'PENDING' ? 'selected' : ''}>PENDING</option>
                    <option value="DISQUALIFIED" ${r.status === 'DISQUALIFIED' ? 'selected' : ''}>DISQUALIFIED</option>
                  </select>
                </td>
                <td class="text-right">
                  <div class="admin-row-actions">
                    <button type="button" class="btn-xs btn-xs-danger" data-del-reg="${r.id}">Delete</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      adminTableContainer.querySelectorAll('[data-reg-status]').forEach(sel => {
        sel.addEventListener('change', () => {
          adminApiRequest(`/api/admin/registrations/${sel.getAttribute('data-reg-status')}`, 'PATCH', { status: sel.value });
        });
      });

      adminTableContainer.querySelectorAll('[data-del-reg]').forEach(btn => {
        btn.addEventListener('click', () => {
          adminApiRequest(`/api/admin/registrations/${btn.getAttribute('data-del-reg')}`, 'DELETE');
        });
      });
      return;
    }

    // TAB 2: MANAGE USERS (PLAYERS)
    if (state.adminTab === 'users') {
      const rows = (state.adminData.players || []).filter(p =>
        !q || p.player_name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
      );

      if (rows.length === 0) {
        adminTableContainer.innerHTML = '<p class="table-empty">No user accounts found.</p>';
        return;
      }

      adminTableContainer.innerHTML = `
        <table class="arena-table">
          <thead>
            <tr>
              <th>Player Name</th>
              <th>Email</th>
              <th>Entries</th>
              <th>Status</th>
              <th>Last Login</th>
              <th class="text-right">Manage User</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(u => {
              const isSuspended = u.account_status === 'SUSPENDED';
              return `
                <tr>
                  <td><strong>${escapeHtml(u.player_name)}</strong></td>
                  <td>${escapeHtml(u.email)}</td>
                  <td>${u.entry_count}</td>
                  <td>
                    <span class="admin-badge ${isSuspended ? 'badge-suspended' : 'badge-active'}">
                      ${escapeHtml(u.account_status)}
                    </span>
                  </td>
                  <td>${formatTimestamp(u.last_login)}</td>
                  <td class="text-right">
                    <div class="admin-row-actions">
                      <button type="button" class="btn-xs" data-toggle-user="${u.id}" data-next-status="${isSuspended ? 'ACTIVE' : 'SUSPENDED'}">
                        ${isSuspended ? 'Activate' : 'Suspend'}
                      </button>
                      <button type="button" class="btn-xs btn-xs-danger" data-del-user="${u.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      adminTableContainer.querySelectorAll('[data-toggle-user]').forEach(btn => {
        btn.addEventListener('click', () => {
          adminApiRequest(`/api/admin/players/${btn.getAttribute('data-toggle-user')}`, 'PATCH', {
            account_status: btn.getAttribute('data-next-status')
          });
        });
      });

      adminTableContainer.querySelectorAll('[data-del-user]').forEach(btn => {
        btn.addEventListener('click', () => {
          adminApiRequest(`/api/admin/players/${btn.getAttribute('data-del-user')}`, 'DELETE');
        });
      });
      return;
    }

    // TAB 3: TOURNAMENTS CONTROL
    if (state.adminTab === 'tournaments') {
      const rows = (state.adminData.tournaments || []).filter(t =>
        !q || t.display_title.toLowerCase().includes(q) || t.category_label.toLowerCase().includes(q)
      );

      adminTableContainer.innerHTML = `
        <table class="arena-table">
          <thead>
            <tr>
              <th>Tournament</th>
              <th>Category</th>
              <th>Enrolled</th>
              <th>Max Slots</th>
              <th>Status</th>
              <th class="text-right">Save</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(t => `
              <tr>
                <td><strong>${escapeHtml(t.display_title)}</strong></td>
                <td>${escapeHtml(t.category_label)}</td>
                <td>${t.registered_count}</td>
                <td>
                  <input type="number" class="admin-select-inline" style="width:70px;" min="${t.registered_count}" max="500" value="${t.max_slots}" data-t-slots="${t.id}">
                </td>
                <td>
                  <select class="admin-select-inline" data-t-status="${t.id}">
                    <option value="OPEN" ${t.status === 'OPEN' ? 'selected' : ''}>OPEN</option>
                    <option value="LIVE" ${t.status === 'LIVE' ? 'selected' : ''}>LIVE</option>
                    <option value="CLOSED" ${t.status === 'CLOSED' ? 'selected' : ''}>CLOSED</option>
                  </select>
                </td>
                <td class="text-right">
                  <button type="button" class="btn-xs" data-save-tourney="${t.id}">Apply</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;

      adminTableContainer.querySelectorAll('[data-save-tourney]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-save-tourney');
          const statusEl = adminTableContainer.querySelector(`[data-t-status="${id}"]`);
          const slotsEl = adminTableContainer.querySelector(`[data-t-slots="${id}"]`);
          adminApiRequest(`/api/admin/tournaments/${id}`, 'PATCH', {
            status: statusEl?.value,
            max_slots: Number(slotsEl?.value)
          });
        });
      });
      return;
    }

    // TAB 4: FEEDBACK MODERATION
    if (state.adminTab === 'feedback') {
      const rows = (state.adminData.feedback || []).filter(f =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.message.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );

      if (rows.length === 0) {
        adminTableContainer.innerHTML = '<p class="table-empty">No feedback entries found.</p>';
        return;
      }

      adminTableContainer.innerHTML = `
        <table class="arena-table">
          <thead>
            <tr>
              <th>Author</th>
              <th>Category &amp; Rating</th>
              <th>Message</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(f => {
              const isReviewed = f.status === 'REVIEWED';
              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(f.name)}</strong>
                    <span class="team-sub">${escapeHtml(f.email)}</span>
                  </td>
                  <td>${escapeHtml(f.category)}<span class="team-sub" style="color:#f59e0b;">${renderStars(f.rating)}</span></td>
                  <td style="max-width:260px;">${escapeHtml(f.message)}</td>
                  <td>
                    <span class="admin-badge ${isReviewed ? 'badge-active' : 'badge-new'}">${escapeHtml(f.status)}</span>
                  </td>
                  <td class="text-right">
                    <div class="admin-row-actions">
                      <button type="button" class="btn-xs" data-toggle-fb="${f.id}" data-next-fb="${isReviewed ? 'NEW' : 'REVIEWED'}">
                        ${isReviewed ? 'Mark New' : 'Mark Reviewed'}
                      </button>
                      <button type="button" class="btn-xs btn-xs-danger" data-del-fb="${f.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;

      adminTableContainer.querySelectorAll('[data-toggle-fb]').forEach(btn => {
        btn.addEventListener('click', () => {
          adminApiRequest(`/api/admin/feedback/${btn.getAttribute('data-toggle-fb')}`, 'PATCH', {
            status: btn.getAttribute('data-next-fb')
          });
        });
      });

      adminTableContainer.querySelectorAll('[data-del-fb]').forEach(btn => {
        btn.addEventListener('click', () => {
          adminApiRequest(`/api/admin/feedback/${btn.getAttribute('data-del-fb')}`, 'DELETE');
        });
      });
    }
  }

  function setupAdminConsole() {
    checkAdminSession();

    if (adminBtn) {
      adminBtn.addEventListener('click', () => {
        if (adminLoginAlert) adminLoginAlert.style.display = 'none';
        if (adminActionAlert) adminActionAlert.style.display = 'none';
        if (state.adminAuthenticated) {
          showAdminConsoleView();
        } else {
          showAdminLoginView();
        }
        openModal(adminModal);
      });
    }

    if (adminLoginForm) {
      adminLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (adminLoginAlert) adminLoginAlert.style.display = 'none';

        const email = (adminEmailInput?.value || '').trim().toLowerCase();
        const password = adminPasswordInput?.value || '';

        if (adminLoginSubmitBtn) adminLoginSubmitBtn.disabled = true;
        try {
          const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            showAlertBox(adminLoginAlert, data.message || 'Invalid credentials.', 'error');
            return;
          }
          state.adminAuthenticated = true;
          updateAdminNavUI(data.admin);
          if (adminPasswordInput) adminPasswordInput.value = '';
          showAdminConsoleView();
        } catch {
          showAlertBox(adminLoginAlert, 'Server unreachable. Ensure server.js is running.', 'error');
        } finally {
          if (adminLoginSubmitBtn) adminLoginSubmitBtn.disabled = false;
        }
      });
    }

    if (adminLogoutBtn) {
      adminLogoutBtn.addEventListener('click', async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        state.adminAuthenticated = false;
        updateAdminNavUI();
        showAdminLoginView();
      });
    }

    if (adminRefreshBtn) {
      adminRefreshBtn.addEventListener('click', loadAdminOverview);
    }

    adminTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        adminTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        state.adminTab = tab.getAttribute('data-admin-tab') || 'registrations';
        renderAdminActiveTab();
      });
    });

    if (adminSearchInput) {
      adminSearchInput.addEventListener('input', () => {
        state.adminSearch = adminSearchInput.value;
        renderAdminActiveTab();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 12. MODAL & MOBILE NAV UTILITIES
  // ---------------------------------------------------------------------------
  function openModal(modalEl) {
    if (!modalEl) return;
    modalEl.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.style.display = 'none';
    document.body.style.overflow = '';
  }

  function setupModals() {
    [
      [confirmModal, modalCloseBtn],
      [confirmModal, modalOkBtn],
      [loginModal, loginCloseBtn],
      [detailsModal, detailsCloseBtn],
      [adminModal, adminCloseBtn]
    ].forEach(([modal, btn]) => {
      if (btn && modal) btn.addEventListener('click', () => closeModal(modal));
    });

    [confirmModal, loginModal, detailsModal, adminModal].forEach(modal => {
      if (!modal) return;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        [confirmModal, loginModal, detailsModal, adminModal].forEach(closeModal);
      }
    });
  }

  function setupMobileMenu() {
    if (!mobileToggle || !navMenu) return;

    mobileToggle.addEventListener('click', () => {
      navMenu.classList.toggle('is-open');
      const isOpen = navMenu.classList.contains('is-open');
      mobileToggle.innerHTML = isOpen
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-solid fa-bars"></i>';
    });

    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('is-open');
        mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
      });
    });
  }

  function setupDataListeners() {
    if (leaderboardGameFilter) {
      leaderboardGameFilter.addEventListener('change', () => {
        loadLeaderboard(leaderboardGameFilter.value);
      });
    }
    if (refreshFeedBtn) {
      refreshFeedBtn.addEventListener('click', () => {
        loadRecentRegistrations();
        loadTournamentsData();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 13. INITIALIZE ALL MODULES & HYDRATE FROM BACKEND
  // ---------------------------------------------------------------------------
  setupCategoryFiltering();
  setupCardRegisterTriggers();
  setupRealtimeValidation();
  setupFormSubmission();
  setupFeedbackSystem();
  setupDetailsModal();
  setupLoginPortal();
  setupAdminConsole();
  setupModals();
  setupMobileMenu();
  setupDataListeners();

  loadTournamentsData();
  loadLeaderboard('all');
  loadRecentRegistrations();
  loadFeedback();
});
