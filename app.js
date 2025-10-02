class CPUScheduler {
    constructor() {
        this.processes = [];
        this.processCounter = 1;
        this.currentAlgorithm = 'FCFS';
        this.results = [];
        
        this.initializeElements();
        this.bindEvents();
        this.updateAlgorithmInfo();
    }

    initializeElements() {
        this.arrivalTimeInput = document.getElementById('arrivalTime');
        this.burstTimeInput = document.getElementById('burstTime');
        this.addProcessBtn = document.getElementById('addProcess');
        this.processItems = document.getElementById('processItems');
        this.fcfsBtn = document.getElementById('fcfsBtn');
        this.sjfBtn = document.getElementById('sjfBtn');
        this.algorithmInfo = document.getElementById('algorithmInfo');
        this.ganttChart = document.getElementById('ganttChart');
        this.timeline = document.getElementById('timeline');
        this.resultsBody = document.getElementById('resultsBody');
        this.averages = document.getElementById('averages');
        this.clearBtn = document.getElementById('clearBtn');
        this.simulateBtn = document.getElementById('simulateBtn');
    }

    bindEvents() {
        this.addProcessBtn.addEventListener('click', () => this.addProcess());
        this.fcfsBtn.addEventListener('click', () => this.setAlgorithm('FCFS'));
        this.sjfBtn.addEventListener('click', () => this.setAlgorithm('SJF'));
        this.clearBtn.addEventListener('click', () => this.clearAll());
        this.simulateBtn.addEventListener('click', () => this.runSimulation());
        
        // Enter key support for inputs
        this.arrivalTimeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addProcess();
        });
        this.burstTimeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addProcess();
        });
    }

    addProcess() {
        const arrivalTime = parseInt(this.arrivalTimeInput.value) || 0;
        const burstTime = parseInt(this.burstTimeInput.value);

        if (!burstTime || burstTime <= 0) {
            this.showAlert('Please enter a valid burst time (greater than 0)');
            return;
        }

        if (arrivalTime < 0) {
            this.showAlert('Arrival time cannot be negative');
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
        this.renderProcessList();
        this.clearInputs();
        this.runSimulation();
    }

    removeProcess(id) {
        this.processes = this.processes.filter(p => p.id !== id);
        this.renderProcessList();
        this.runSimulation();
    }

    renderProcessList() {
        this.processItems.innerHTML = '';
        
        if (this.processes.length === 0) {
            this.processItems.innerHTML = '<p style="text-align: center; color: var(--color-text-secondary); padding: 20px;">No processes added yet. Add processes using the form above.</p>';
            return;
        }
        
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
                <button class="remove-btn" onclick="scheduler.removeProcess(${process.id})">
                    Remove
                </button>
            `;
            
            this.processItems.appendChild(processItem);
        });
    }

    setAlgorithm(algorithm) {
        this.currentAlgorithm = algorithm;
        
        // Update button states
        document.querySelectorAll('.algorithm-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        if (algorithm === 'FCFS') {
            this.fcfsBtn.classList.add('active');
        } else {
            this.sjfBtn.classList.add('active');
        }
        
        this.updateAlgorithmInfo();
        this.runSimulation();
    }

    updateAlgorithmInfo() {
        const algorithmDescriptions = {
            'FCFS': 'Non-preemptive algorithm where processes are executed in order of arrival time. Simple but may cause convoy effect with long processes.',
            'SJF': 'Non-preemptive algorithm where processes with shortest burst time execute first among available processes. Provides optimal average waiting time.'
        };
        
        this.algorithmInfo.innerHTML = `<p>${algorithmDescriptions[this.currentAlgorithm]}</p>`;
    }

    runSimulation() {
        if (this.processes.length === 0) {
            this.clearResults();
            return;
        }

        let scheduledProcesses;
        
        if (this.currentAlgorithm === 'FCFS') {
            scheduledProcesses = this.scheduleFCFS();
        } else {
            scheduledProcesses = this.scheduleSJF();
        }
        
        this.results = this.calculateTimes(scheduledProcesses);
        this.renderGanttChart(scheduledProcesses);
        this.renderResults();
    }

    scheduleFCFS() {
        // Sort by arrival time, then by process ID for stability
        const sorted = [...this.processes].sort((a, b) => {
            if (a.arrivalTime === b.arrivalTime) {
                return a.id - b.id;
            }
            return a.arrivalTime - b.arrivalTime;
        });

        let currentTime = 0;
        const scheduled = [];

        sorted.forEach(process => {
            const startTime = Math.max(currentTime, process.arrivalTime);
            const endTime = startTime + process.burstTime;
            
            scheduled.push({
                ...process,
                startTime: startTime,
                endTime: endTime
            });
            
            currentTime = endTime;
        });

        return scheduled;
    }

    scheduleSJF() {
        const processes = [...this.processes];
        const scheduled = [];
        let currentTime = 0;

        while (processes.length > 0) {
            // Get available processes (arrived by current time)
            const available = processes.filter(p => p.arrivalTime <= currentTime);
            
            if (available.length === 0) {
                // No process available, jump to next arrival time
                currentTime = Math.min(...processes.map(p => p.arrivalTime));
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
            const endTime = startTime + shortest.burstTime;

            scheduled.push({
                ...shortest,
                startTime: startTime,
                endTime: endTime
            });

            currentTime = endTime;
            const index = processes.findIndex(p => p.id === shortest.id);
            processes.splice(index, 1);
        }

        return scheduled;
    }

    calculateTimes(scheduledProcesses) {
        return scheduledProcesses.map(process => {
            const completionTime = process.endTime;
            const turnaroundTime = completionTime - process.arrivalTime;
            const waitingTime = turnaroundTime - process.burstTime;

            return {
                ...process,
                completionTime: completionTime,
                turnaroundTime: turnaroundTime,
                waitingTime: waitingTime
            };
        });
    }

    renderGanttChart(scheduledProcesses) {
        this.ganttChart.innerHTML = '';
        this.timeline.innerHTML = '';

        if (scheduledProcesses.length === 0) return;

        const maxTime = Math.max(...scheduledProcesses.map(p => p.endTime));
        const chartWidth = this.ganttChart.offsetWidth || 800;

        // Create Gantt bars
        scheduledProcesses.forEach((process, index) => {
            setTimeout(() => {
                const row = document.createElement('div');
                row.className = 'gantt-row';

                const bar = document.createElement('div');
                bar.className = `gantt-bar process-${(process.id - 1) % 6 + 1}`;
                
                const width = (process.burstTime / maxTime) * (chartWidth - 100);
                const leftOffset = (process.startTime / maxTime) * (chartWidth - 100);
                
                bar.style.width = `${width}px`;
                bar.style.marginLeft = `${leftOffset}px`;
                bar.textContent = `${process.name} (${process.burstTime})`;
                
                // Add hover tooltip
                bar.title = `${process.name}: Start=${process.startTime}, End=${process.endTime}, Burst=${process.burstTime}`;
                
                row.appendChild(bar);
                this.ganttChart.appendChild(row);
            }, index * 200);
        });

        // Create timeline
        setTimeout(() => {
            this.renderTimeline(maxTime, chartWidth);
        }, scheduledProcesses.length * 200);
    }

    renderTimeline(maxTime, chartWidth) {
        const timePoints = new Set([0]);
        
        this.results.forEach(process => {
            timePoints.add(process.startTime);
            timePoints.add(process.endTime);
        });

        const sortedTimes = Array.from(timePoints).sort((a, b) => a - b);
        
        sortedTimes.forEach(time => {
            const marker = document.createElement('div');
            marker.className = 'timeline-marker';
            
            const leftOffset = (time / maxTime) * (chartWidth - 100);
            marker.style.position = 'absolute';
            marker.style.left = `${leftOffset}px`;
            
            marker.innerHTML = `
                <div class="timeline-tick"></div>
                <span>${time}</span>
            `;
            
            this.timeline.appendChild(marker);
        });
    }

    renderResults() {
        this.resultsBody.innerHTML = '';
        
        this.results.forEach((process, index) => {
            setTimeout(() => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td><strong>${process.name}</strong></td>
                    <td>${process.arrivalTime}</td>
                    <td>${process.burstTime}</td>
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
        this.ganttChart.innerHTML = '<p style="text-align: center; color: var(--color-text-secondary); margin: 40px 0;">Add processes to see the Gantt chart</p>';
        this.timeline.innerHTML = '';
        this.resultsBody.innerHTML = '';
        this.averages.innerHTML = '';
    }

    clearInputs() {
        this.arrivalTimeInput.value = '';
        this.burstTimeInput.value = '';
        this.arrivalTimeInput.focus();
    }

    clearAll() {
        this.processes = [];
        this.processCounter = 1;
        this.results = [];
        this.renderProcessList();
        this.clearResults();
        this.clearInputs();
    }

    showAlert(message) {
        // Simple alert for now - could be enhanced with custom modal
        alert(message);
    }

    // Add sample processes for demonstration
    addSampleProcesses() {
        const sampleProcesses = [
            { arrival: 0, burst: 5 },
            { arrival: 1, burst: 3 },
            { arrival: 2, burst: 8 },
            { arrival: 3, burst: 6 }
        ];

        sampleProcesses.forEach((sample, index) => {
            setTimeout(() => {
                this.arrivalTimeInput.value = sample.arrival;
                this.burstTimeInput.value = sample.burst;
                this.addProcess();
            }, index * 500 + 500);
        });
    }
}

// Initialize the scheduler when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.scheduler = new CPUScheduler();
    scheduler.renderProcessList(); // Initialize with empty state
    scheduler.clearResults(); // Initialize empty results
});

// Utility functions for enhanced interactions
document.addEventListener('DOMContentLoaded', () => {
    // Add pulse animation to simulate button when processes are added
    const simulateBtn = document.getElementById('simulateBtn');
    
    const originalAddProcess = CPUScheduler.prototype.addProcess;
    CPUScheduler.prototype.addProcess = function() {
        originalAddProcess.call(this);
        simulateBtn.classList.add('pulse-animation');
        setTimeout(() => {
            simulateBtn.classList.remove('pulse-animation');
        }, 600);
    };
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key) {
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
                    scheduler.addSampleProcesses();
                    break;
            }
        }
        
        // Switch algorithms with F1/F2
        if (e.key === 'F1') {
            e.preventDefault();
            scheduler.setAlgorithm('FCFS');
        } else if (e.key === 'F2') {
            e.preventDefault();
            scheduler.setAlgorithm('SJF');
        }
    });
    
    // Enhanced hover effects for Gantt bars
    document.addEventListener('mouseover', (e) => {
        if (e.target.classList.contains('gantt-bar')) {
            e.target.style.transform = 'scale(1.02)';
            e.target.style.zIndex = '10';
        }
    });
    
    document.addEventListener('mouseout', (e) => {
        if (e.target.classList.contains('gantt-bar')) {
            e.target.style.transform = 'scale(1)';
            e.target.style.zIndex = '1';
        }
    });

    // Add helpful tooltips and instructions
    const addBtn = document.getElementById('addProcess');
    addBtn.title = 'Add a new process to the scheduling queue';
    
    const fcfsBtn = document.getElementById('fcfsBtn');
    fcfsBtn.title = 'First Come First Serve - processes execute in arrival order';
    
    const sjfBtn = document.getElementById('sjfBtn');
    sjfBtn.title = 'Shortest Job First - shortest processes execute first';
    
    const simulateBtn = document.getElementById('simulateBtn');
    simulateBtn.title = 'Run the simulation with current processes and algorithm';
    
    const clearBtn = document.getElementById('clearBtn');
    clearBtn.title = 'Clear all processes and start over';
});

// Performance monitoring and optimization
class PerformanceMonitor {
    static startTimer(label) {
        console.time(label);
    }
    
    static endTimer(label) {
        console.timeEnd(label);
    }
    
    static logSchedulingMetrics(results) {
        if (results.length === 0) return;
        
        const avgTurnaround = results.reduce((sum, p) => sum + p.turnaroundTime, 0) / results.length;
        const avgWaiting = results.reduce((sum, p) => sum + p.waitingTime, 0) / results.length;
        const totalTime = Math.max(...results.map(p => p.completionTime));
        
        console.log('Scheduling Metrics:', {
            processes: results.length,
            avgTurnaround: avgTurnaround.toFixed(2),
            avgWaiting: avgWaiting.toFixed(2),
            totalTime: totalTime,
            cpuUtilization: ((results.reduce((sum, p) => sum + p.burstTime, 0) / totalTime) * 100).toFixed(2) + '%'
        });
    }
}

// Export for potential testing or extensions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CPUScheduler, PerformanceMonitor };
}