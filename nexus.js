document.addEventListener('DOMContentLoaded', () => {
    initDate();
    initTimeline();
    loadTasks();
    setupEventListeners();
});

function initDate() {
    const dateDisplay = document.getElementById('current-date');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date().toLocaleDateString('es-ES', options);
    dateDisplay.textContent = today.charAt(0).toUpperCase() + today.slice(1);
}

function initTimeline() {
    const timeline = document.getElementById('timeline');
    timeline.innerHTML = '';
    
    // Generar horas de 8:00 AM a 8:00 PM
    for (let i = 8; i <= 20; i++) {
        const ampm = i >= 12 ? 'PM' : 'AM';
        const hour = i > 12 ? i - 12 : i;
        
        const slot = document.createElement('div');
        slot.className = 'time-slot';
        slot.innerHTML = `
            <div class="time-label">${hour}:00 ${ampm}</div>
            <div class="time-dropzone" id="time-${i}" ondrop="drop(event)" ondragover="allowDrop(event)"></div>
        `;
        timeline.appendChild(slot);
    }
}

function setupEventListeners() {
    const input = document.getElementById('new-task-input');
    const btn = document.getElementById('add-task-btn');
    
    btn.addEventListener('click', () => {
        const text = input.value.trim();
        if (text) {
            createTask(text, 'col-todo');
            input.value = '';
            saveTasks();
        }
    });

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            btn.click();
        }
    });
}

function createTask(text, targetId, taskId = null) {
    const target = document.getElementById(targetId);
    // If target is a kanban column, append to .task-list. If it's a timeline slot, append directly to it.
    const dropzone = target.classList.contains('kanban-column') ? target.querySelector('.task-list') : target;
    
    if (!dropzone) return;

    const id = taskId || 'task-' + Date.now();
    const card = document.createElement('div');
    card.className = 'task-card';
    card.id = id;
    card.draggable = true;
    card.ondragstart = drag;
    
    card.innerHTML = `
        <p>${text}</p>
        <button class="delete-btn" onclick="deleteTask('${id}')">×</button>
    `;
    
    dropzone.appendChild(card);
}

function deleteTask(id) {
    const card = document.getElementById(id);
    if (card) {
        card.style.transform = 'scale(0.8)';
        card.style.opacity = '0';
        setTimeout(() => {
            card.remove();
            saveTasks();
        }, 200);
    }
}

// --- DRAG AND DROP API ---
function allowDrop(ev) {
    ev.preventDefault();
    const target = ev.target.closest('.task-list, .time-dropzone');
    if(target) target.classList.add('drag-over');
}

function drag(ev) {
    ev.dataTransfer.setData("text", ev.target.id);
    // Remove drag-over classes just in case
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

document.addEventListener('dragleave', (ev) => {
    const target = ev.target.closest('.task-list, .time-dropzone');
    if(target) target.classList.remove('drag-over');
});

function drop(ev) {
    ev.preventDefault();
    const data = ev.dataTransfer.getData("text");
    const card = document.getElementById(data);
    
    const dropzone = ev.target.closest('.task-list, .time-dropzone');
    
    if (dropzone && card) {
        dropzone.classList.remove('drag-over');
        dropzone.appendChild(card);
        saveTasks();
    }
}

// --- LOCAL STORAGE (Persistencia) ---
function saveTasks() {
    const state = {
        'col-todo': [],
        'col-progress': [],
        'col-done': []
    };

    // Save Kanban tasks
    ['col-todo', 'col-progress', 'col-done'].forEach(colId => {
        const list = document.getElementById(colId).querySelector('.task-list');
        Array.from(list.children).forEach(card => {
            state[colId].push({ id: card.id, text: card.querySelector('p').innerText });
        });
    });

    // Save Timeline tasks
    for (let i = 8; i <= 20; i++) {
        const slotId = `time-${i}`;
        state[slotId] = [];
        const slot = document.getElementById(slotId);
        if (slot) {
            Array.from(slot.children).forEach(card => {
                state[slotId].push({ id: card.id, text: card.querySelector('p').innerText });
            });
        }
    }

    localStorage.setItem('nexus_tasks', JSON.stringify(state));
}

function loadTasks() {
    const saved = localStorage.getItem('nexus_tasks');
    if (saved) {
        const state = JSON.parse(saved);
        
        // Cargar ejemplo si está vacío todo
        let isEmpty = true;
        for (let key in state) {
            if (state[key].length > 0) isEmpty = false;
        }

        if (isEmpty) {
            loadExampleTasks();
            return;
        }

        for (let locationId in state) {
            state[locationId].forEach(task => {
                createTask(task.text, locationId, task.id);
            });
        }
    } else {
        loadExampleTasks();
    }
}

function loadExampleTasks() {
    createTask('Revisar reportes de la UTA', 'col-todo');
    createTask('Auditoría Hospitalaria (Agendar)', 'col-todo');
    createTask('Reunión de avance', 'time-10');
    createTask('Comida 🌮', 'time-14');
}
