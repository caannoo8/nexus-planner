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

    // Music Player Setup
    const audio = document.getElementById('lofi-audio');
    const playBtn = document.getElementById('play-pause-btn');
    const volumeSlider = document.getElementById('volume-slider');
    const vinyl = document.getElementById('vinyl-disc');
    const stationSelector = document.getElementById('station-selector');
    const trackTitle = document.getElementById('track-title');
    const trackDesc = document.getElementById('track-desc');
    
    let isPlaying = false;

    if (audio && playBtn && volumeSlider) {
        audio.volume = volumeSlider.value;

        playBtn.addEventListener('click', () => {
            if (isPlaying) {
                audio.pause();
                playBtn.innerHTML = '▶';
                vinyl.style.animationPlayState = 'paused';
            } else {
                audio.play().catch(e => console.error('Audio play failed', e));
                playBtn.innerHTML = '⏸';
                vinyl.style.animationPlayState = 'running';
            }
            isPlaying = !isPlaying;
        });

        volumeSlider.addEventListener('input', (e) => {
            audio.volume = e.target.value;
        });

        if (stationSelector) {
            stationSelector.addEventListener('change', (e) => {
                const selectedOption = e.target.options[e.target.selectedIndex];
                
                // Pause current, change source, and play if it was already playing
                audio.src = e.target.value;
                trackTitle.textContent = selectedOption.getAttribute('data-title');
                trackDesc.textContent = selectedOption.getAttribute('data-desc');
                
                if (isPlaying) {
                    audio.play().catch(err => console.error('Audio play failed', err));
                }
            });
        }
        
        // Tab switching logic
        const tabBtns = document.querySelectorAll('.tab-btn');
        const playerModes = document.querySelectorAll('.player-mode');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                playerModes.forEach(mode => mode.style.display = 'none');
                
                const targetId = btn.getAttribute('data-target');
                document.getElementById(targetId).style.display = 'flex';

                if (targetId !== 'mode-radio' && isPlaying) {
                    audio.pause();
                    playBtn.innerHTML = '▶';
                    vinyl.style.animationPlayState = 'paused';
                    isPlaying = false;
                }
            });
        });

        // Dynamic URL Input Handlers
        const spotifyInput = document.getElementById('spotify-input');
        const spotifyFrame = document.getElementById('spotify-frame');
        if (spotifyInput && spotifyFrame) {
            spotifyInput.addEventListener('change', (e) => {
                let url = e.target.value.trim();
                if (url.includes('spotify.com')) {
                    const parts = url.split('spotify.com/');
                    if (parts.length > 1) {
                        const path = parts[1].split('?')[0];
                        spotifyFrame.src = `https://open.spotify.com/embed/${path}?utm_source=generator&theme=0`;
                    }
                }
            });
        }
    }

    // Toggle minimize with ESC and ENTER
    document.addEventListener('keydown', (e) => {
        // Ignorar si el usuario está escribiendo en algún input
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

        const musicWidget = document.getElementById('music-widget');
        if (musicWidget) {
            if (e.key === 'Escape') {
                musicWidget.classList.add('minimized');
            } else if (e.key === 'Enter') {
                musicWidget.classList.remove('minimized');
            }
        }
    });

    // Iniciar chequeo de alarmas
    requestNotificationPermission();
    setInterval(checkAlarms, 60000); // Revisar cada minuto
    checkAlarms(); // Revisar al cargar
}

// --- SISTEMA DE ALARMAS ---
let lastAlarmHour = -1;

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

function checkAlarms() {
    const now = new Date();
    const currentHour = now.getHours();
    
    // Si la hora cambió (ej. pasaron de las 9:59 a las 10:00)
    if (currentHour !== lastAlarmHour) {
        lastAlarmHour = currentHour; // Actualizamos para no repetir
        
        const slotId = `time-${currentHour}`;
        const slot = document.getElementById(slotId);
        
        // Si el slot existe (está entre 8 y 20) y tiene tareas (cartas)
        // Recordar que el primer elemento es el time-label, pero las tareas se agregan como div.task-card al time-dropzone
        if (slot) {
            const taskCards = slot.querySelectorAll('.task-card');
            if (taskCards.length > 0) {
                triggerTaskAlarm(currentHour, taskCards.length);
            }
        }
    }
}

function triggerTaskAlarm(hour, taskCount) {
    // Reproducir un sonido de notificación (campana suave)
    const alarmSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    alarmSound.volume = 0.8;
    alarmSound.play().catch(e => console.log('El navegador bloqueó el auto-play del sonido:', e));

    const formatHour = hour > 12 ? `${hour - 12}:00 PM` : `${hour}:00 AM`;
    const message = `Tienes ${taskCount} tarea(s) programada(s) para las ${formatHour}.`;

    // Notificación visual del sistema operativo
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('¡Es Hora!', {
            body: message,
            icon: 'https://cdn-icons-png.flaticon.com/512/825/825590.png'
        });
    } else {
        // Fallback: mostrar un alert si no hay permisos de notificación
        alert(`¡Alarma Nexum! \n${message}`);
    }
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
