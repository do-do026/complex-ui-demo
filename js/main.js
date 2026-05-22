/* ============================================
   Complex UI Components - Interactive Logic
   ============================================ */

// --- Utility Functions ---
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

// ============================================
// Navigation Scroll Effect
// ============================================
function initNavScroll() {
  const nav = $('.nav');
  if (!nav) return;

  const links = $$('.nav-links a');
  const sections = $$('section[id]');

  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 10);

    // Active link highlighting
    let current = '';
    sections.forEach(sec => {
      const top = sec.offsetTop - 100;
      if (y >= top) current = sec.getAttribute('id');
    });
    links.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
}

// ============================================
// Kanban Board - Drag & Drop
// ============================================
function initKanban() {
  const kanban = $('.kanban');
  if (!kanban) return;

  const cols = $$('.kanban-col', kanban);
  let dragItem = null;
  let dragSourceCol = null;
  let ghostEl = null;

  cols.forEach(col => {
    const items = $$('.kanban-item', col);

    items.forEach(item => {
      item.setAttribute('draggable', 'true');

      item.addEventListener('dragstart', (e) => {
        dragItem = item;
        dragSourceCol = col;
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', '');

        // Create ghost
        const ghost = item.cloneNode(true);
        ghost.classList.add('drag-ghost');
        ghost.style.position = 'fixed';
        ghost.style.pointerEvents = 'none';
        ghost.style.width = item.offsetWidth + 'px';
        ghost.style.top = '-1000px';
        ghost.style.left = '-1000px';
        ghost.style.zIndex = '9999';
        document.body.appendChild(ghost);
        ghostEl = ghost;
        e.dataTransfer.setDragImage(ghost, ghost.offsetWidth / 2, 20);
      });

      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        dragItem = null;
        dragSourceCol = null;
        if (ghostEl) { ghostEl.remove(); ghostEl = null; }
        cols.forEach(c => c.classList.remove('drag-over'));
        updateKanbanCounts();
      });

      item.addEventListener('drag', (e) => {
        if (ghostEl && e.clientX && e.clientY) {
          ghostEl.style.top = (e.clientY - 50) + 'px';
          ghostEl.style.left = (e.clientX - ghostEl.offsetWidth / 2) + 'px';
        }
      });
    });

    col.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragItem && col !== dragSourceCol) {
        col.classList.add('drag-over');
      }
    });

    col.addEventListener('dragleave', () => {
      col.classList.remove('drag-over');
    });

    col.addEventListener('drop', (e) => {
      e.preventDefault();
      col.classList.remove('drag-over');

      if (!dragItem || !dragSourceCol) return;

      const itemsList = $('.kanban-items', col);
      if (!itemsList) return;

      // Find closest item for insertion
      const afterEl = getDragAfterElement(itemsList, e.clientY);
      if (afterEl) {
        itemsList.insertBefore(dragItem, afterEl);
      } else {
        itemsList.appendChild(dragItem);
      }
    });

    // Add item button
    const addBtn = $('.kanban-add', col);
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const itemsList = $('.kanban-items', col);
        const newItem = createKanbanItem(col);
        itemsList.appendChild(newItem);
        setupKanbanItem(newItem, col);
        updateKanbanCounts();
        newItem.scrollIntoView({ behavior: 'smooth' });
      });
    }
  });
}

function getDragAfterElement(container, y) {
  const items = [...container.querySelectorAll('.kanban-item:not(.dragging)')];

  return items.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function createKanbanItem(col) {
  const item = document.createElement('div');
  item.className = 'kanban-item';
  item.setAttribute('draggable', 'true');

  const colTitle = $('.kanban-col-title', col)?.textContent?.trim() || 'Task';
  const tags = ['design', 'dev', 'bug', 'feature', 'docs'];
  const randomTag = tags[Math.floor(Math.random() * tags.length)];

  item.innerHTML = `
    <div class="kanban-item-title">New Task</div>
    <div class="kanban-item-desc">Click to edit this task description</div>
    <div class="kanban-item-meta">
      <span class="kanban-item-tag tag-${randomTag}">${randomTag}</span>
      <div class="kanban-item-avatars">
        <div class="kanban-item-avatar" style="background:#5b6af0">JD</div>
      </div>
    </div>
  `;

  return item;
}

function setupKanbanItem(item, col) {
  item.setAttribute('draggable', 'true');

  item.addEventListener('dragstart', (e) => {
    dragItem = item;
    dragSourceCol = col;
    item.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    const ghost = item.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.style.position = 'fixed';
    ghost.style.pointerEvents = 'none';
    ghost.style.width = item.offsetWidth + 'px';
    document.body.appendChild(ghost);
    ghostEl = ghost;
    e.dataTransfer.setDragImage(ghost, ghost.offsetWidth / 2, 20);
  });

  item.addEventListener('dragend', () => {
    item.classList.remove('dragging');
    dragItem = null;
    dragSourceCol = null;
    if (ghostEl) { ghostEl.remove(); ghostEl = null; }
    $$('.kanban-col').forEach(c => c.classList.remove('drag-over'));
    updateKanbanCounts();
  });
}

let dragItem = null;
let dragSourceCol = null;
let ghostEl = null;

function updateKanbanCounts() {
  $$('.kanban-col').forEach(col => {
    const count = $$('.kanban-item', col).length;
    const countEl = $('.kanban-col-count', col);
    if (countEl) countEl.textContent = count;
  });
}

// ============================================
// 3D Card Flip
// ============================================
function initCardFlip() {
  const cards = $$('.card-flip-inner');

  cards.forEach(card => {
    card.addEventListener('click', () => {
      card.classList.toggle('flipped');
    });

    // Keyboard accessibility
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'Flip card for details');
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.classList.toggle('flipped');
      }
    });
  });
}

// ============================================
// Multi-Step Form Wizard
// ============================================
function initFormWizard() {
  const wizard = $('.wizard-container');
  if (!wizard) return;

  const steps = $$('.wizard-step-content', wizard);
  const indicators = $$('.wizard-step-indicator', wizard);
  const prevBtn = $('.wizard-prev', wizard);
  const nextBtn = $('.wizard-next', wizard);
  const submitBtn = $('.wizard-submit', wizard);
  let currentStep = 0;

  function showStep(index) {
    const direction = index > currentStep ? 1 : -1;

    steps.forEach((step, i) => {
      if (i === currentStep && i !== index) {
        step.classList.add('exiting');
        setTimeout(() => {
          step.classList.remove('active', 'exiting');
          if (i === index) step.classList.add('active');
        }, 200);
      } else if (i === index) {
        step.classList.remove('exiting');
        step.classList.add('active');
      } else {
        step.classList.remove('active', 'exiting');
      }
    });

    indicators.forEach((ind, i) => {
      ind.classList.remove('active', 'completed');
      if (i < index) ind.classList.add('completed');
      if (i === index) ind.classList.add('active');
    });

    currentStep = index;
    updateButtons();
  }

  function updateButtons() {
    if (prevBtn) prevBtn.style.display = currentStep === 0 ? 'none' : '';
    if (nextBtn) nextBtn.style.display = currentStep === steps.length - 1 ? 'none' : '';
    if (submitBtn) submitBtn.style.display = currentStep === steps.length - 1 ? '' : 'none';
  }

  function validateStep(index) {
    const step = steps[index];
    const inputs = $$('input[required], select[required], textarea[required]', step);
    let valid = true;

    inputs.forEach(input => {
      const errorEl = input.parentElement?.querySelector('.form-error-msg');
      if (!input.value.trim()) {
        input.classList.add('error');
        if (errorEl) errorEl.classList.add('visible');
        valid = false;
      } else {
        input.classList.remove('error');
        if (errorEl) errorEl.classList.remove('visible');
      }
    });

    // Email validation
    const emailInput = $('input[type="email"]', step);
    if (emailInput && emailInput.value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const errorEl = emailInput.parentElement?.querySelector('.form-error-msg');
      if (!emailRegex.test(emailInput.value)) {
        emailInput.classList.add('error');
        if (errorEl) { errorEl.textContent = 'Please enter a valid email address'; errorEl.classList.add('visible'); }
        valid = false;
      } else {
        emailInput.classList.remove('error');
        if (errorEl) errorEl.classList.remove('visible');
      }
    }

    return valid;
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (validateStep(currentStep) && currentStep < steps.length - 1) {
        showStep(currentStep + 1);
      }
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentStep > 0) showStep(currentStep - 1);
    });
  }

  // Form check (radio) selection
  $$('.form-check').forEach(check => {
    check.addEventListener('click', function() {
      const parent = this.parentElement;
      $$('.form-check', parent).forEach(c => c.classList.remove('selected'));
      this.classList.add('selected');
      const radio = $('input[type="radio"]', this);
      if (radio) radio.checked = true;
    });
  });

  if (submitBtn) {
    submitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (validateStep(currentStep)) {
        // Show success
        wizard.innerHTML = `
          <div class="wizard-success">
            <div class="wizard-success-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3>Submission Successful</h3>
            <p>Your information has been received. We'll get back to you within 24 hours.</p>
            <button class="btn btn-primary" onclick="location.reload()">Start Over</button>
          </div>
        `;
      }
    });
  }

  // Live validation on blur
  steps.forEach(step => {
    $$('input[required], select[required], textarea[required]', step).forEach(input => {
      input.addEventListener('blur', () => {
        const errorEl = input.parentElement?.querySelector('.form-error-msg');
        if (!input.value.trim()) {
          input.classList.add('error');
          if (errorEl) errorEl.classList.add('visible');
        } else {
          input.classList.remove('error');
          if (errorEl) errorEl.classList.remove('visible');
        }
      });

      input.addEventListener('input', () => {
        if (input.value.trim()) {
          input.classList.remove('error');
          const errorEl = input.parentElement?.querySelector('.form-error-msg');
          if (errorEl) errorEl.classList.remove('visible');
        }
      });
    });
  });

  // Initialize
  showStep(0);
}

// ============================================
// Toast Notification System
// ============================================
const ToastSystem = {
  container: null,
  toasts: [],
  counter: 0,

  init() {
    this.container = document.querySelector('.toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(title, message, type = 'info', duration = 4000) {
    if (!this.container) this.init();

    const id = ++this.counter;
    const icons = {
      success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
      error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <div class="toast-icon">${icons[type]}</div>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        <div class="toast-msg">${message}</div>
      </div>
      <button class="toast-close" aria-label="Dismiss notification">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <div class="toast-progress" style="animation-duration:${duration}ms"></div>
    `;

    this.container.appendChild(toast);
    this.toasts.push({ id, el: toast, timer: null });

    // Auto dismiss
    const timer = setTimeout(() => this.dismiss(id), duration);
    this.toasts[this.toasts.length - 1].timer = timer;

    // Close button
    toast.querySelector('.toast-close').addEventListener('click', () => this.dismiss(id));

    // Max 5 toasts
    if (this.toasts.length > 5) {
      this.dismiss(this.toasts[0].id);
    }

    return id;
  },

  dismiss(id) {
    const idx = this.toasts.findIndex(t => t.id === id);
    if (idx === -1) return;

    const { el, timer } = this.toasts[idx];
    clearTimeout(timer);

    el.classList.add('removing');
    el.addEventListener('animationend', () => {
      el.remove();
    }, { once: true });

    // Force remove after animation
    setTimeout(() => { if (el.parentNode) el.remove(); }, 350);

    this.toasts.splice(idx, 1);
  },

  success(title, msg) { return this.show(title, msg, 'success'); },
  error(title, msg) { return this.show(title, msg, 'error'); },
  warning(title, msg) { return this.show(title, msg, 'warning'); },
  info(title, msg) { return this.show(title, msg, 'info'); }
};

function initToastDemo() {
  const demo = $('.toast-demo');
  if (!demo) return;

  const triggers = {
    '.toast-trigger-success': () => ToastSystem.success('Success', 'Operation completed successfully.'),
    '.toast-trigger-error': () => ToastSystem.error('Error', 'Something went wrong. Please try again.'),
    '.toast-trigger-warning': () => ToastSystem.warning('Warning', 'Your storage is almost full.'),
    '.toast-trigger-info': () => ToastSystem.info('Update Available', 'A new version is ready to install.'),
  };

  Object.entries(triggers).forEach(([sel, fn]) => {
    const btn = $(sel);
    if (btn) btn.addEventListener('click', fn);
  });
}

// ============================================
// Dashboard Charts
// ============================================
function initDashboard() {
  const lineCanvas = $('#chart-line');
  const donutCanvas = $('#chart-donut');

  if (lineCanvas) drawLineChart(lineCanvas);
  if (donutCanvas) drawDonutChart(donutCanvas);
}

function drawLineChart(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = 280 * dpr;
  canvas.style.width = rect.width + 'px';
  canvas.style.height = '280px';
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = 280;
  const pad = { top: 20, right: 30, bottom: 40, left: 50 };
  const chartW = w - pad.left - pad.right;
  const chartH = h - pad.top - pad.bottom;

  // Data
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const data1 = [4200, 4800, 5100, 5600, 6200, 7100, 7800, 7400, 8200, 9100, 8700, 9400];
  const data2 = [3100, 3400, 3700, 4100, 4400, 4800, 5200, 5000, 5500, 5800, 5600, 6100];
  const maxVal = Math.max(...data1, ...data2) * 1.15;

  // Grid lines
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--color-border-light').trim() || '#eef0f4';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();

    // Y-axis labels
    ctx.setLineDash([]);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--color-text-tertiary').trim() || '#9ca3af';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), pad.left - 8, y + 4);
    ctx.setLineDash([4, 4]);
  }
  ctx.setLineDash([]);

  // X-axis labels
  const step = Math.max(1, Math.floor(months.length / 6));
  for (let i = 0; i < months.length; i += step) {
    const x = pad.left + (chartW / (months.length - 1)) * i;
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--color-text-tertiary').trim() || '#9ca3af';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(months[i], x, h - pad.bottom + 20);
  }

  // Draw line function
  function drawLine(data, color) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    data.forEach((val, i) => {
      const x = pad.left + (chartW / (data.length - 1)) * i;
      const y = pad.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Area fill
    ctx.lineTo(pad.left + chartW, pad.top + chartH);
    ctx.lineTo(pad.left, pad.top + chartH);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
    gradient.addColorStop(0, color + '20');
    gradient.addColorStop(1, color + '02');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Dots
    data.forEach((val, i) => {
      const x = pad.left + (chartW / (data.length - 1)) * i;
      const y = pad.top + chartH - (val / maxVal) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  const accent = getComputedStyle(document.body).getPropertyValue('--color-accent').trim() || '#5b6af0';
  const success = getComputedStyle(document.body).getPropertyValue('--color-success').trim() || '#10b981';

  drawLine(data1, accent);
  drawLine(data2, success);
}

function drawDonutChart(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  const size = Math.min(rect.width, 280);

  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  ctx.scale(dpr, dpr);

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 20;
  const innerR = outerR * 0.65;

  const data = [
    { value: 45, color: '#5b6af0', label: 'Desktop' },
    { value: 30, color: '#10b981', label: 'Mobile' },
    { value: 15, color: '#f59e0b', label: 'Tablet' },
    { value: 10, color: '#ef4444', label: 'Other' },
  ];

  const total = data.reduce((s, d) => s + d.value, 0);
  let startAngle = -Math.PI / 2;

  data.forEach(segment => {
    const sliceAngle = (segment.value / total) * Math.PI * 2;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, startAngle + sliceAngle);
    ctx.arc(cx, cy, innerR, startAngle + sliceAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = segment.color;
    ctx.fill();

    // Gap
    ctx.beginPath();
    ctx.arc(cx, cy, (outerR + innerR) / 2, startAngle + sliceAngle, startAngle + sliceAngle + 0.02);
    ctx.lineWidth = 3;
    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--color-surface').trim() || '#fff';
    ctx.stroke();

    startAngle += sliceAngle;
  });

  // Center text is in HTML overlay
}

// ============================================
// Infinite Scroll Gallery
// ============================================
function initGallery() {
  const grid = $('.gallery-grid');
  const loader = $('.gallery-loader');
  if (!grid || !loader) return;

  let page = 1;
  let loading = false;
  let hasMore = true;

  const categories = ['Dashboard', 'Mobile App', 'Landing Page', 'E-commerce', 'SaaS', 'Portfolio', 'Admin Panel', 'Blog', 'Social Media'];
  const colorPairs = [
    ['#eef0ff', '#5b6af0'], ['#ecfdf5', '#10b981'], ['#fffbeb', '#f59e0b'],
    ['#fef2f2', '#ef4444'], ['#f0f9ff', '#3b82f6'], ['#fdf2f8', '#ec4899'],
    ['#f5f3ff', '#8b5cf6'], ['#f0fdf4', '#22c55e'], ['#fff7ed', '#f97316'],
    ['#f1f5f9', '#64748b'], ['#ecfeff', '#06b6d4'], ['#fff1f2', '#f43f5e']
  ];

  function generateSVG(index, colors) {
    const patterns = [
      // Grid pattern
      `<rect width="100%" height="100%" fill="${colors[0]}"/>
       <defs><pattern id="g${index}" width="40" height="40" patternUnits="userSpaceOnUse">
         <rect width="40" height="40" fill="none"/>
         <circle cx="20" cy="20" r="2" fill="${colors[1]}" opacity="0.3"/>
       </pattern></defs>
       <rect width="100%" height="100%" fill="url(#g${index})"/>
       <circle cx="50%" cy="50%" r="30" fill="${colors[1]}" opacity="0.15"/>`,

      // Diagonal lines
      `<rect width="100%" height="100%" fill="${colors[0]}"/>
       <defs><pattern id="g${index}" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
         <line x1="0" y1="0" x2="0" y2="30" stroke="${colors[1]}" stroke-width="1" opacity="0.15"/>
       </pattern></defs>
       <rect width="100%" height="100%" fill="url(#g${index})"/>
       <rect x="20%" y="30%" width="60%" height="40%" rx="12" fill="${colors[1]}" opacity="0.08"/>`,

      // Wave pattern
      `<rect width="100%" height="100%" fill="${colors[0]}"/>
       <path d="M0,80 Q50,60 100,80 T200,80 T300,80 T400,80" fill="none" stroke="${colors[1]}" stroke-width="1.5" opacity="0.2"/>
       <path d="M0,140 Q50,120 100,140 T200,140 T300,140 T400,140" fill="none" stroke="${colors[1]}" stroke-width="1.5" opacity="0.15"/>
       <path d="M0,200 Q50,180 100,200 T200,200 T300,200 T400,200" fill="none" stroke="${colors[1]}" stroke-width="1.5" opacity="0.1"/>`
    ];

    return patterns[index % patterns.length];
  }

  function createGalleryItem(index) {
    const colors = colorPairs[index % colorPairs.length];
    const category = categories[index % categories.length];
    const heights = [280, 340, 240, 380, 300, 260, 360, 320, 290, 350];
    const h = heights[index % heights.length];
    const rowSpan = Math.round(h / 10);

    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.style.setProperty('--row-span', rowSpan);
    item.style.animationDelay = `${(index % 8) * 60}ms`;
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', `${category} design #${index + 1}`);

    item.innerHTML = `
      <div class="gallery-item-image" style="height:${h - 60}px; background:${colors[0]};">
        <svg width="100%" height="100%" viewBox="0 0 400 ${h - 60}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          ${generateSVG(index, colors)}
        </svg>
      </div>
      <div class="gallery-item-body">
        <div class="gallery-item-category">${category}</div>
        <div class="gallery-item-title">Design Concept #${index + 1}</div>
      </div>
    `;

    item.addEventListener('click', () => openLightbox(item));
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(item);
      }
    });

    return item;
  }

  function openLightbox(item) {
    const existing = $('.gallery-lightbox');
    if (existing) existing.remove();

    const lightbox = document.createElement('div');
    lightbox.className = 'gallery-lightbox';
    lightbox.innerHTML = `
      <div class="gallery-lightbox-content">
        ${item.querySelector('.gallery-item-image').outerHTML}
        <div style="padding:24px">
          <div class="gallery-item-category">${item.querySelector('.gallery-item-category').textContent}</div>
          <h3 style="font-size:1.25rem;font-weight:700;margin-top:4px">${item.querySelector('.gallery-item-title').textContent}</h3>
          <p style="color:var(--color-text-secondary);margin-top:8px;line-height:1.6">A detailed exploration of interface design principles, focusing on visual hierarchy, color harmony, and intuitive user flows.</p>
        </div>
      </div>
    `;

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.remove();
    });

    document.addEventListener('keydown', function escHandler(e) {
      if (e.key === 'Escape') {
        lightbox.remove();
        document.removeEventListener('keydown', escHandler);
      }
    });

    document.body.appendChild(lightbox);
  }

  function loadMore() {
    if (loading || !hasMore) return;
    loading = true;
    loader.style.display = 'flex';

    // Simulate network delay
    setTimeout(() => {
      const fragment = document.createDocumentFragment();
      const startIdx = (page - 1) * 8;

      for (let i = 0; i < 8; i++) {
        fragment.appendChild(createGalleryItem(startIdx + i));
      }

      grid.appendChild(fragment);
      page++;
      loading = false;
      loader.style.display = 'none';

      if (page > 5) {
        hasMore = false;
        const endEl = document.createElement('div');
        endEl.className = 'gallery-loader-end';
        endEl.textContent = 'You have reached the end of the gallery';
        grid.appendChild(endEl);
        loader.remove();
      }
    }, 800 + Math.random() * 600);
  }

  // Intersection Observer for infinite scroll
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        loadMore();
      }
    });
  }, { rootMargin: '200px' });

  observer.observe(loader);

  // Initial load
  loadMore();
}

// ============================================
// Scroll Reveal Animations
// ============================================
function initScrollReveal() {
  const reveals = $$('.reveal');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  reveals.forEach(el => observer.observe(el));
}

// ============================================
// Theme Toggle
// ============================================
function initThemeToggle() {
  const toggle = $('.theme-toggle');
  if (!toggle) return;

  // Check saved preference
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') {
    document.body.classList.add('dark');
    document.body.classList.remove('light');
  } else if (saved === 'light') {
    document.body.classList.add('light');
    document.body.classList.remove('dark');
  }

  toggle.addEventListener('click', () => {
    const isDark = document.body.classList.contains('dark');
    if (isDark) {
      document.body.classList.remove('dark');
      document.body.classList.add('light');
      localStorage.setItem('theme', 'light');
    } else {
      document.body.classList.add('dark');
      document.body.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    }
  });
}

// ============================================
// Smooth Scroll for Nav Links
// ============================================
function initSmoothScroll() {
  $$('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ============================================
// Canvas Charts Resize Handler
// ============================================
function initChartResize() {
  const lineCanvas = $('#chart-line');
  if (!lineCanvas) return;

  const redraw = debounce(() => {
    if ($('#chart-line')) drawLineChart($('#chart-line'));
    if ($('#chart-donut')) drawDonutChart($('#chart-donut'));
  }, 250);

  window.addEventListener('resize', redraw);
}

// ============================================
// Init Everything
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initNavScroll();
  initKanban();
  initCardFlip();
  initFormWizard();
  ToastSystem.init();
  initToastDemo();
  initDashboard();
  initGallery();
  initScrollReveal();
  initThemeToggle();
  initSmoothScroll();
  initChartResize();
});

// Show a welcome toast on load
window.addEventListener('load', () => {
  setTimeout(() => {
    ToastSystem.info('Welcome', 'All interactive components are ready. Try them out!');
  }, 500);
});
