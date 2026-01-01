// State machine configuration
    const STATE_MACHINE = {
      pending: ['active', 'archived'],
      active: ['complete', 'pending', 'archived'],
      complete: ['archived', 'active'],
      archived: ['pending']
    };

    const STATE_LABELS = {
      pending: 'PENDING',
      active: 'ACTIVE',
      complete: 'COMPLETE',
      archived: 'ARCHIVED'
    };

    const STORAGE_KEY = 'task-engine-state';

    // State
    let tasks = [];
    let currentFilter = 'all';
    let currentPriority = 'medium';
    let isFormOpen = false;

    // Utility functions
    const generateId = () => `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const loadFromStorage = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.error('Failed to load from storage:', e);
        return [];
      }
    };

    const saveToStorage = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch (e) {
        console.error('Failed to save to storage:', e);
      }
    };

    const formatTime = (timestamp) => {
      const date = new Date(timestamp);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    // Task operations
    const createTask = (title, description, priority) => {
      const now = Date.now();
      const newTask = {
        id: generateId(),
        title,
        description,
        state: 'pending',
        createdAt: now,
        updatedAt: now,
        priority
      };
      tasks.unshift(newTask);
      saveToStorage();
      render();
      return newTask;
    };

    const transitionState = (taskId, newState) => {
      const task = tasks.find(t => t.id === taskId);
      if (!task) return false;

      const validTransitions = STATE_MACHINE[task.state];
      if (!validTransitions.includes(newState)) {
        console.warn(`Invalid state transition: ${task.state} → ${newState}`);
        return false;
      }

      task.state = newState;
      task.updatedAt = Date.now();
      saveToStorage();
      render();
      return true;
    };

    const deleteTask = (taskId) => {
      tasks = tasks.filter(t => t.id !== taskId);
      saveToStorage();
      render();
    };

    const getFilteredTasks = () => {
      if (currentFilter === 'all') return tasks;
      return tasks.filter(t => t.state === currentFilter);
    };

    const getTaskCounts = () => {
      return tasks.reduce((acc, task) => {
        acc[task.state] = (acc[task.state] || 0) + 1;
        acc.all = (acc.all || 0) + 1;
        return acc;
      }, { all: 0, pending: 0, active: 0, complete: 0, archived: 0 });
    };

    // Render functions
    const renderTaskCard = (task) => {
      const validTransitions = STATE_MACHINE[task.state];
      const transitionButtons = validTransitions.map(state => `
        <button class="transition-btn ${state}" data-task-id="${task.id}" data-new-state="${state}">
          ${STATE_LABELS[state]}
        </button>
      `).join('');

      return `
        <div class="task-card ${task.state} animate-slide-in" data-task-id="${task.id}">
          <div class="task-header">
            <div class="task-info">
              <h3 class="task-title">${escapeHtml(task.title)}</h3>
              <div class="task-meta">
                <span class="task-badge ${task.state}">${STATE_LABELS[task.state]}</span>
                <span class="task-priority ${task.priority}">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-sm">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  ${task.priority.toUpperCase()}
                </span>
              </div>
            </div>
            <button class="delete-btn" data-delete-id="${task.id}" aria-label="Delete task">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
          ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
          <div class="task-footer">
            <div class="task-time">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-sm">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>${formatTime(task.updatedAt)}</span>
            </div>
            ${validTransitions.length > 0 ? `
              <div class="task-transitions">
                <span style="color: var(--muted-foreground); margin-right: 0.25rem;">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-sm">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </span>
                ${transitionButtons}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    };

    const escapeHtml = (text) => {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    };

    const render = () => {
      const counts = getTaskCounts();
      const filteredTasks = getFilteredTasks();

      // Update header counts
      document.getElementById('header-active-count').textContent = counts.active || 0;
      document.getElementById('header-total-count').textContent = counts.all || 0;

      // Update storage records
      document.getElementById('storage-records').textContent = counts.all || 0;

      // Update metrics
      document.getElementById('metric-pending').textContent = counts.pending || 0;
      document.getElementById('metric-active').textContent = counts.active || 0;
      document.getElementById('metric-complete').textContent = counts.complete || 0;
      document.getElementById('metric-archived').textContent = counts.archived || 0;

      // Update filter counts
      document.getElementById('filter-all-count').textContent = `(${counts.all || 0})`;
      document.getElementById('filter-pending-count').textContent = `(${counts.pending || 0})`;
      document.getElementById('filter-active-count').textContent = `(${counts.active || 0})`;
      document.getElementById('filter-complete-count').textContent = `(${counts.complete || 0})`;
      document.getElementById('filter-archived-count').textContent = `(${counts.archived || 0})`;

      // Update task count
      document.getElementById('task-count').textContent = filteredTasks.length;

      // Render task list
      const taskList = document.getElementById('task-list');
      if (filteredTasks.length === 0) {
        taskList.innerHTML = `
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="empty-icon">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="9" y1="15" x2="15" y2="15"></line>
            </svg>
            <p class="empty-title">NO TASKS FOUND</p>
            <p class="empty-subtitle">Create a new task to get started</p>
          </div>
        `;
      } else {
        taskList.innerHTML = filteredTasks.map((task, i) => {
          const html = renderTaskCard(task);
          return `<div style="animation-delay: ${i * 50}ms">${html}</div>`;
        }).join('');
      }

      // Update filter button active states
      document.querySelectorAll('.filter-btn').forEach(btn => {
        const filter = btn.dataset.filter;
        btn.classList.remove('active');
        if (filter === currentFilter) {
          btn.classList.add('active');
        }
      });
    };

    // Event delegation for task actions
    document.getElementById('task-list').addEventListener('click', (e) => {
      // Handle transition buttons
      const transitionBtn = e.target.closest('.transition-btn');
      if (transitionBtn) {
        const taskId = transitionBtn.dataset.taskId;
        const newState = transitionBtn.dataset.newState;
        transitionState(taskId, newState);
        return;
      }

      // Handle delete buttons
      const deleteBtn = e.target.closest('.delete-btn');
      if (deleteBtn) {
        const taskId = deleteBtn.dataset.deleteId;
        deleteTask(taskId);
        return;
      }
    });

    // Filter buttons
    document.getElementById('filter-buttons').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (btn) {
        currentFilter = btn.dataset.filter;
        render();
      }
    });

    // Create task form
    const createBtn = document.getElementById('create-btn');
    const createForm = document.getElementById('create-form');
    const closeFormBtn = document.getElementById('close-form-btn');
    const cancelBtn = document.getElementById('cancel-btn');
    const titleInput = document.getElementById('task-title');
    const descriptionInput = document.getElementById('task-description');
    const submitBtn = document.getElementById('submit-btn');

    const showForm = () => {
      createBtn.classList.add('hidden');
      createForm.classList.remove('hidden');
      titleInput.focus();
      isFormOpen = true;
    };

    const hideForm = () => {
      createBtn.classList.remove('hidden');
      createForm.classList.add('hidden');
      titleInput.value = '';
      descriptionInput.value = '';
      currentPriority = 'medium';
      updatePriorityButtons();
      isFormOpen = false;
    };

    const updatePriorityButtons = () => {
      document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.priority === currentPriority) {
          btn.classList.add('active');
        }
      });
    };

    createBtn.addEventListener('click', showForm);
    closeFormBtn.addEventListener('click', hideForm);
    cancelBtn.addEventListener('click', hideForm);

    // Priority buttons
    document.querySelectorAll('.priority-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentPriority = btn.dataset.priority;
        updatePriorityButtons();
      });
    });

    // Form submission
    createForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = titleInput.value.trim();
      if (!title) return;

      const description = descriptionInput.value.trim();
      createTask(title, description, currentPriority);
      hideForm();
    });

    // Update submit button state
    titleInput.addEventListener('input', () => {
      submitBtn.disabled = !titleInput.value.trim();
    });

    // Initialize
    document.getElementById('year').textContent = new Date().getFullYear();
    tasks = loadFromStorage();
    render();