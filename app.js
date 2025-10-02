class CPUScheduler {
    constructor() {
        this.processes = [];
        this.processCounter = 1;
        this.currentAlgorithm = 'FCFS';
        this.results = [];
        this.isInitialized = false;
        
        // Initialize when DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        console.log('Initializing CPU Scheduler...');
        
        try {
            this.initializeElements();
            this.bindEvents();
            this.updateUI();
            this.isInitialized = true;
            console.log('CPU Scheduler initialized successfully');
        } catch (error) {
            console.error('Failed to initialize CPU Scheduler:', error);
        }
    }

    initializeElements() {
        // Input elements
        this.arrivalTimeInput = document.getElementById('arrivalTime');
        this.burstTimeInput = document.getElementById('burstTime');
        this.addProcessBtn = document.getElementById('addProcessBtn');
        
        // Process list
        this.processItems = document.getElementById('processItems');
        
        // Algorithm buttons
        this.fcfsBtn = document.getElementById('fcfsBtn');
        this.sjfBtn = document.getElementById('sjfBtn');
        this.algorithmInfo = document.getElementById('algorithmInfo');
        
        // Control buttons
        this.clearBtn = document.getElementById('clearBtn');
        this.simulateBtn = document.getElementById('simulateBtn');
        this.sampleBtn = document.getElementById('sampleBtn');
        
        // Results elements
        this.ganttChart = document.getElementById('ganttChart');
        this.timeline = document.getElementById('timeline');
        this.resultsBody = document.getElementById('resultsBody');
        this.averages = document.getElementById('averages');

        // Validate all elements exist
        const requiredElements = [
            'arrivalTimeInput', 'burstTimeInput', 'addProcessBtn', 'processItems',
            'fcfsBtn', 'sjfBtn', 'algorithmInfo', 'clearBtn', 'simulateBtn',
            'sampleBtn', 'ganttChart', 'timeline', 'resultsBody', 'averages'
        ];

        for (const element of requiredElements) {
            if (!this[element]) {
                throw new Error(`Required element ${element} not found`);
            }
        }
    }

    bindEvents() {
        // Add process functionality
        this.addProcessBtn.addEventListener('click', () => this.addProcess());
        
        // Enter key support for inputs
        this.arrivalTimeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addProcess();
        });
        this.burstTimeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addProcess();
        });

        // Improved input validation with proper event handling
        this.burstTimeInput.addEventListener('input', () => {
            // Allow the input to update naturally, then validate
            setTimeout(() => this.validateInputs(), 0);
        });
        this.arrivalTimeInput.addEventListener('input', () => {
            // Allow the input to update naturally, then validate
            setTimeout(() => this.validateInputs(), 0);
        });

        // Clear input selection on focus for better UX
        this.arrivalTimeInput.addEventListener('focus', () => {
            // Small delay to allow natural focus behavior
            setTimeout(() => this.arrivalTimeInput.select(), 10);
        });
        this.burstTimeInput.addEventListener('focus', () => {
            setTimeout(() => this.burstTimeInput.select(), 10);
        });
        
        // Algorithm selection
        this.fcfsBtn.addEventListener('click', () => this.setAlgorithm('FCFS'));
        this.sjfBtn.addEventListener('click', () => this.setAlgorithm('SJF'));
        
        // Control buttons
        this.clearBtn.addEventListener('click', () => this.clearAll());
        this.simulateBtn.addEventListener('click', () => this.runSimulation());
        this.sampleBtn.addEventListener('click', () => this.loadSampleData());
    }

    validateInputs() {
        const arrivalTimeValue = this.arrivalTimeInput.value.trim();
        const burstTimeValue = this.burstTimeInput.value.trim();
        
        // Allow empty arrival time (defaults to 0)
        const arrivalTime = arrivalTimeValue === '' ? 0 : parseInt(arrivalTimeValue);
        const burstTime = parseInt(burstTimeValue);
        
        // More flexible validation
        const isArrivalValid = arrivalTimeValue === '' || (!isNaN(arrivalTime) && arrivalTime >= 0);
        const isBurstValid = !isNaN(burstTime) && burstTime > 0;
        
        const isValid = isArrivalValid && isBurstValid;
        this.addProcessBtn.disabled = !isValid;
        
        return isValid;
    }

    addProcess() {
        const arrivalTimeValue = this.arrivalTimeInput.value.trim();
        const burstTimeValue = this.burstTimeInput.value.trim();
        
        const arrivalTime = arrivalTimeValue === '' ? 0 : parseInt(arrivalTimeValue);
        const burstTime = parseInt(burstTimeValue);

        // Validate inputs
        if (isNaN(arrivalTime) || arrivalTime < 0) {
            alert('Please enter a valid arrival time (0 or greater)');
            this.arrivalTimeInput.focus();
            return;
        }

        if (isNaN(burstTime) || burstTime <= 0) {
            alert('Please enter a valid burst time (greater than 0)');
            this.burstTimeInput.focus();
            return;
        }

        const process = {
            id: this.processCounter,
            name: `P${this.processCounter}`,
            arrivalTime: arrivalTime,
            burstTime: burstTime
        };

        this.processes.push(process);
        this.processCounter++;
        
        console.log('Added process:', process);
        
        this.updateUI();
        this.clearInputs();
        
        // Auto-run simulation if we have processes
        if (this.processes.length > 0) {
            this.runSimulation();
        }
    }

    removeProcess(id) {
        console.log('Removing process with id:', id);
        this.processes = this.processes.filter(p => p.id !== id);
        this.updateUI();
        
        // Re-run simulation with remaining processes
        if (this.processes.length > 0) {
            this.runSimulation();
        } else {
            this.clearResults();
        }
    }

    setAlgorithm(algorithm) {
        console.log('Setting algorithm to:', algorithm);
        this.currentAlgorithm = algorithm;
        
        // Update button states
        this.fcfsBtn.classList.toggle('active', algorithm === 'FCFS');
        this.sjfBtn.classList.toggle('active', algorithm === 'SJF');
        
        this.updateAlgorithmInfo();
        
        // Re-run simulation if we have processes
        if (this.processes.length > 0) {
            this.runSimulation();
        }
    }

    updateAlgorithmInfo() {
        const algorithmDescriptions = {
            'FCFS': 'FCFS executes processes in the order of their arrival time. Simple but may cause convoy effect with long processes.',
            'SJF': 'SJF executes the shortest available process first. Provides optimal average waiting time but may cause starvation.'
        };
        
        this.algorithmInfo.innerHTML = `<p>${algorithmDescriptions[this.currentAlgorithm]}</p>`;
    }

    updateUI() {
        this.renderProcessList();
        this.updateSimulateButton();
    }

    updateSimulateButton() {
        this.simulateBtn.disabled = this.processes.length === 0;
    }

    renderProcessList() {
        if (this.processes.length === 0) {
            this.processItems.innerHTML = '<div class="empty-state">No processes added yet. Add processes using the form above.</div>';
            return;
        }
        
        this.processItems.innerHTML = '';
        
        this.processes.forEach((process, index) => {
            const processItem = document.createElement('div');
            processItem.className = 'process-item';
            processItem.style.animationDelay = `${index * 0.1}s`;
            
            processItem.innerHTML = `
                <div class="process-info">
                    <span class="process-name">${process.name}</span>
                    <span class="process-details">
                        Arrival: ${process.arrivalTime}, Burst: ${process.burstTime}
                    </span>
                </div>
                <button class="remove-btn" data-process-id="${process.id}">
                    Remove
                </button>
            `;
            
            // Add event listener for remove button
            const removeBtn = processItem.querySelector('.remove-btn');
            removeBtn.addEventListener('click', () => this.removeProcess(process.id));
            
            this.processItems.appendChild(processItem);
        });
    }

    runSimulation() {
        console.log('Running simulation with algorithm:', this.currentAlgorithm);
        
        if (this.processes.length === 0) {
            this.clearResults();
            return;
        }

        try {
            let scheduledProcesses;
            
            if (this.currentAlgorithm === 'FCFS') {
                scheduledProcesses = this.scheduleFCFS();
            } else {
                scheduledProcesses = this.scheduleSJF();
            }
            
            console.log('Scheduled processes:', scheduledProcesses);
            
            this.results = this.calculateMetrics(scheduledProcesses);
            console.log('Calculated results:', this.results);
            
            this.renderGanttChart(this.results);
            this.renderResults();
            
        } catch (error) {
            console.error('Error during simulation:', error);
            alert('Error during simulation. Please check your inputs and try again.');
        }
    }

    scheduleFCFS() {
        // Sort by arrival time, then by process ID for stability
        const sortedProcesses = [...this.processes].sort((a, b) => {
            if (a.arrivalTime === b.arrivalTime) {
                return a.id - b.id;
            }
            return a.arrivalTime - b.arrivalTime;
        });

        let currentTime = 0;
        const scheduled = [];

        sortedProcesses.forEach(process => {
            const startTime = Math.max(currentTime, process.arrivalTime);
            const completionTime = startTime + process.burstTime;
            
            scheduled.push({
                ...process,
                startTime: startTime,
                completionTime: completionTime
            });
            
            currentTime = completionTime;
        });

        return scheduled;
    }

    scheduleSJF() {
        const processesCopy = [...this.processes];
        const scheduled = [];
        let currentTime = 0;

        while (processesCopy.length > 0) {
            // Get available processes (arrived by current time)
            const available = processesCopy.filter(p => p.arrivalTime <= currentTime);
            
            if (available.length === 0) {
                // No process available, jump to next arrival time
                currentTime = Math.min(...processesCopy.map(p => p.arrivalTime));
                continue;
            }

            // Find process with shortest burst time among available
            const shortest = available.reduce((min, process) => {
                if (process.burstTime < min.burstTime) {
                    return process;
                } else if (process.burstTime === min.burstTime) {
                    // Tie-breaker: earlier arrival time, then process ID
                    if (process.arrivalTime < min.arrivalTime) {
                        return process;
                    } else if (process.arrivalTime === min.arrivalTime && process.id < min.id) {
                        return process;
                    }
                }
                return min;
            });

            const startTime = Math.max(currentTime, shortest.arrivalTime);
            const completionTime = startTime + shortest.burstTime;

            scheduled.push({
                ...shortest,
                startTime: startTime,
                completionTime: completionTime
            });

            currentTime = completionTime;
            
            // Remove the scheduled process
            const index = processesCopy.findIndex(p => p.id === shortest.id);
            processesCopy.splice(index, 1);
        }

        return scheduled;
    }

    calculateMetrics(scheduledProcesses) {
        return scheduledProcesses.map(process => {
            const turnaroundTime = process.completionTime - process.arrivalTime;
            const waitingTime = turnaroundTime - process.burstTime;

            return {
                ...process,
                turnaroundTime: turnaroundTime,
                waitingTime: waitingTime
            };
        });
    }

    renderGanttChart(results) {
        if (results.length === 0) {
            this.ganttChart.innerHTML = '<div class="empty-chart">Add processes and run simulation to see the Gantt chart</div>';
            this.timeline.innerHTML = '';
            return;
        }

        const maxTime = Math.max(...results.map(p => p.completionTime));

        this.ganttChart.innerHTML = '';
        this.timeline.innerHTML = '';

        // Create Gantt bars with animation
        results.forEach((process, index) => {
            setTimeout(() => {
                const row = document.createElement('div');
                row.className = 'gantt-row';

                const bar = document.createElement('div');
                bar.className = `gantt-bar process-${(process.id - 1) % 6 + 1}`;
                
                const widthPercent = (process.burstTime / maxTime) * 100;
                const leftPercent = (process.startTime / maxTime) * 100;
                
                bar.style.width = `${widthPercent}%`;
                bar.style.marginLeft = `${leftPercent}%`;
                bar.textContent = `${process.name}`;
                
                // Add tooltip
                bar.title = `${process.name}: Start=${process.startTime}, Duration=${process.burstTime}, End=${process.completionTime}`;
                
                row.appendChild(bar);
                this.ganttChart.appendChild(row);
            }, index * 300);
        });

        // Create timeline after all bars are rendered
        setTimeout(() => {
            this.renderTimeline(maxTime);
        }, results.length * 300 + 200);
    }

    renderTimeline(maxTime) {
        const timePoints = new Set([0]);
        
        this.results.forEach(process => {
            timePoints.add(process.startTime);
            timePoints.add(process.completionTime);
        });

        const sortedTimes = Array.from(timePoints).sort((a, b) => a - b);
        
        sortedTimes.forEach(time => {
            const marker = document.createElement('div');
            marker.className = 'timeline-marker';
            
            const leftPercent = (time / maxTime) * 100;
            marker.style.left = `${leftPercent}%`;
            
            marker.innerHTML = `
                <div class="timeline-tick"></div>
                <span>${time}</span>
            `;
            
            this.timeline.appendChild(marker);
        });
    }

    renderResults() {
        if (this.results.length === 0) {
            this.resultsBody.innerHTML = `
                <tr class="empty-row">
                    <td colspan="7" style="text-align: center; color: var(--color-text-secondary);">
                        No results yet. Run simulation to see detailed calculations.
                    </td>
                </tr>
            `;
            this.averages.innerHTML = '';
            return;
        }

        // Clear existing results
        this.resultsBody.innerHTML = '';
        
        // Add results with animation
        this.results.forEach((process, index) => {
            setTimeout(() => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${process.name}</strong></td>
                    <td>${process.arrivalTime}</td>
                    <td>${process.burstTime}</td>
                    <td>${process.startTime}</td>
                    <td>${process.completionTime}</td>
                    <td>${process.turnaroundTime}</td>
                    <td>${process.waitingTime}</td>
                `;
                this.resultsBody.appendChild(row);
            }, index * 100);
        });

        // Calculate and display averages
        setTimeout(() => {
            this.renderAverages();
        }, this.results.length * 100 + 200);
    }

    renderAverages() {
        const avgTurnaround = this.results.reduce((sum, p) => sum + p.turnaroundTime, 0) / this.results.length;
        const avgWaiting = this.results.reduce((sum, p) => sum + p.waitingTime, 0) / this.results.length;

        this.averages.innerHTML = `
            <div class="average-item">
                <div class="average-label">Average Turnaround Time</div>
                <div class="average-value">${avgTurnaround.toFixed(2)}</div>
            </div>
            <div class="average-item">
                <div class="average-label">Average Waiting Time</div>
                <div class="average-value">${avgWaiting.toFixed(2)}</div>
            </div>
        `;
    }

    clearResults() {
        this.ganttChart.innerHTML = '<div class="empty-chart">Add processes and run simulation to see the Gantt chart</div>';
        this.timeline.innerHTML = '';
        this.resultsBody.innerHTML = `
            <tr class="empty-row">
                <td colspan="7" style="text-align: center; color: var(--color-text-secondary);">
                    No results yet. Run simulation to see detailed calculations.
                </td>
            </tr>
        `;
        this.averages.innerHTML = '';
    }

    clearInputs() {
        this.arrivalTimeInput.value = '';
        this.burstTimeInput.value = '';
        this.burstTimeInput.focus();
        // Trigger validation update
        setTimeout(() => this.validateInputs(), 0);
    }

    clearAll() {
        console.log('Clearing all data...');
        this.processes = [];
        this.processCounter = 1;
        this.results = [];
        this.updateUI();
        this.clearResults();
        this.clearInputs();
    }

    loadSampleData() {
        console.log('Loading sample data...');
        
        // Clear existing data first
        this.clearAll();
        
        const sampleProcesses = [
            { arrival: 0, burst: 3 },
            { arrival: 1, burst: 1 },
            { arrival: 2, burst: 4 },
            { arrival: 3, burst: 2 }
        ];

        // Add processes sequentially with visual feedback
        let processIndex = 0;
        
        const addNextProcess = () => {
            if (processIndex < sampleProcesses.length) {
                const sample = sampleProcesses[processIndex];
                this.arrivalTimeInput.value = sample.arrival;
                this.burstTimeInput.value = sample.burst;
                this.addProcess();
                processIndex++;
                
                // Add next process after a short delay
                setTimeout(addNextProcess, 400);
            }
        };
        
        // Start adding processes after a brief delay
        setTimeout(addNextProcess, 300);
    }
}

// Initialize the scheduler
let scheduler;

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing scheduler...');
    scheduler = new CPUScheduler();
});

// Expose scheduler globally for debugging
window.scheduler = scheduler;

// Additional utility functions and event handlers
document.addEventListener('DOMContentLoaded', () => {
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (!scheduler || !scheduler.isInitialized) return;
        
        // Ctrl/Cmd + shortcuts
        if (e.ctrlKey || e.metaKey) {
            switch(e.key.toLowerCase()) {
                case 'r':
                    e.preventDefault();
                    scheduler.runSimulation();
                    break;
                case 'k':
                    e.preventDefault();
                    scheduler.clearAll();
                    break;
                case 's':
                    e.preventDefault();
                    scheduler.loadSampleData();
                    break;
            }
        }
        
        // F-key shortcuts for algorithm switching
        if (e.key === 'F1') {
            e.preventDefault();
            scheduler.setAlgorithm('FCFS');
        } else if (e.key === 'F2') {
            e.preventDefault();
            scheduler.setAlgorithm('SJF');
        }
    });
    
    // Add enhanced interactions
    document.addEventListener('click', (e) => {
        // Add pulse animation to simulate button after adding processes
        if (e.target && e.target.id === 'addProcessBtn') {
            const simulateBtn = document.getElementById('simulateBtn');
            if (simulateBtn && !simulateBtn.disabled) {
                simulateBtn.classList.add('pulse-animation');
                setTimeout(() => {
                    simulateBtn.classList.remove('pulse-animation');
                }, 600);
            }
        }
    });

    // Enhanced tooltips for better UX
    setTimeout(() => {
        const elements = [
            { id: 'addProcessBtn', tooltip: 'Add a new process to the scheduling queue (Enter key works too)' },
            { id: 'fcfsBtn', tooltip: 'First Come First Serve - processes execute in arrival order (F1)' },
            { id: 'sjfBtn', tooltip: 'Shortest Job First - shortest available process executes first (F2)' },
            { id: 'simulateBtn', tooltip: 'Run the simulation with current processes and selected algorithm (Ctrl+R)' },
            { id: 'clearBtn', tooltip: 'Clear all processes and start over (Ctrl+K)' },
            { id: 'sampleBtn', tooltip: 'Load sample process data for demonstration (Ctrl+S)' }
        ];

        elements.forEach(({ id, tooltip }) => {
            const element = document.getElementById(id);
            if (element) {
                element.title = tooltip;
            }
        });
    }, 1000);
});

console.log('CPU Scheduler app.js loaded successfully');