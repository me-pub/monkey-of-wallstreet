/**
 * Main Application
 * Orchestrates the Monkey of Wall Street Simulator
 */

class App {
    constructor() {
        this.dataLoader = new DataLoader();
        this.simulator = null;
        this.chartManager = new ChartManager();
        this.isLoading = false;
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            this.showLoading('Loading stock data...');

            // Load data
            await this.dataLoader.loadData();

            // Initialize simulator with data loader
            this.simulator = new MonkeySimulator(this.dataLoader);

            // Set up date inputs
            this.setupDateInputs();

            // Bind event listeners
            this.bindEvents();

            // Update stock count display
            this.updateStockCount();

            this.hideLoading();

            console.log('App initialized successfully');
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showError('Failed to load stock data. Please refresh the page.');
        }
    }

    /**
     * Set up date input constraints
     */
    setupDateInputs() {
        const startDate = document.getElementById('startDate');
        const endDate = document.getElementById('endDate');

        if (!startDate || !endDate) return;

        const { min, max } = this.dataLoader.dateRange;

        startDate.min = this.dataLoader.formatDateForInput(min);
        startDate.max = this.dataLoader.formatDateForInput(max);
        endDate.min = this.dataLoader.formatDateForInput(min);
        endDate.max = this.dataLoader.formatDateForInput(max);

        // Set default range (1 year)
        const defaultStart = new Date(max);
        defaultStart.setFullYear(defaultStart.getFullYear() - 1);

        startDate.value = this.dataLoader.formatDateForInput(defaultStart);
        endDate.value = this.dataLoader.formatDateForInput(max);
    }

    /**
     * Update stock count display
     */
    updateStockCount() {
        const countEl = document.getElementById('stockCount');
        if (countEl && this.dataLoader.stocksList) {
            countEl.textContent = this.dataLoader.stocksList.length;
        }
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Run simulation button
        document.getElementById('runSimulation')?.addEventListener('click', () => {
            this.runSimulation();
        });

        // Reset button
        document.getElementById('resetSimulation')?.addEventListener('click', () => {
            this.reset();
        });

        // Randomize dates button
        document.getElementById('randomizeDates')?.addEventListener('click', () => {
            this.randomizeDates();
        });

        // Number of monkeys slider
        const slider = document.getElementById('numMonkeys');
        const sliderValue = document.getElementById('numMonkeysValue');
        if (slider && sliderValue) {
            slider.addEventListener('input', () => {
                sliderValue.textContent = slider.value;
            });
        }
    }

    /**
     * Randomize date range
     */
    randomizeDates() {
        const range = this.dataLoader.getRandomDateRange(252, 1260); // 1-5 years
        if (!range) return;

        const startDate = document.getElementById('startDate');
        const endDate = document.getElementById('endDate');

        startDate.value = this.dataLoader.formatDateForInput(range.start);
        endDate.value = this.dataLoader.formatDateForInput(range.end);

        // Visual feedback
        const btn = document.getElementById('randomizeDates');
        btn.textContent = '✓ Randomized!';
        setTimeout(() => {
            btn.textContent = '🎲 Randomize Dates';
        }, 1000);
    }

    /**
     * Run the simulation
     */
    async runSimulation() {
        if (this.isLoading) return;

        try {
            this.showLoading('Monkeys are picking stocks...');

            // Get config from UI
            const config = this.getSimulationConfig();

            // Validate
            if (!config.startDate || !config.endDate) {
                throw new Error('Please select a valid date range');
            }

            if (config.startDate >= config.endDate) {
                throw new Error('Start date must be before end date');
            }

            // Run simulation (use setTimeout to allow UI to update)
            await new Promise(resolve => setTimeout(resolve, 100));

            const results = this.simulator.runSimulation(config);

            // Display results
            this.displayResults(results);

            this.hideLoading();

        } catch (error) {
            console.error('Simulation error:', error);
            this.showError(error.message);
            this.hideLoading();
        }
    }

    /**
     * Get simulation configuration from UI
     */
    getSimulationConfig() {
        return {
            investment: parseFloat(document.getElementById('investment')?.value) || 10000,
            startDate: new Date(document.getElementById('startDate')?.value),
            endDate: new Date(document.getElementById('endDate')?.value),
            numMonkeys: parseInt(document.getElementById('numMonkeys')?.value) || 50,
            strategy: 'stock-picking'
        };
    }

    /**
     * Display simulation results
     */
    displayResults(results) {
        const { indexResult, monkeyResults, stats } = results;

        // Show results section
        document.getElementById('resultsSection')?.classList.remove('hidden');

        // Update stat cards
        this.updateStatCard('indexReturn', stats.indexReturn, '%');
        this.updateStatCard('avgMonkeyReturn', stats.avgMonkeyReturn, '%');
        this.updateStatCard('monkeyWinRate', stats.winRate, '%', `${stats.monkeysBeatingIndex}/${stats.totalMonkeys}`);
        this.updateStatCard('bestMonkey', stats.maxMonkeyReturn, '%');

        // Render charts
        this.chartManager.renderPerformanceChart(indexResult, monkeyResults, 10);
        this.chartManager.renderDistributionChart(monkeyResults, stats.indexReturn);
        this.chartManager.renderWinRateChart(stats);

        // Display best monkey's stock picks
        this.displayStockPicks(stats.bestMonkeyPicks, 'bestMonkeyPicks');

        // Confetti if majority beat the market
        if (stats.winRate > 50) {
            this.triggerConfetti();
        }

        // Scroll to results
        document.getElementById('resultsSection')?.scrollIntoView({ behavior: 'smooth' });
    }

    /**
     * Display stock picks table
     */
    displayStockPicks(picks, elementId) {
        const container = document.getElementById(elementId);
        if (!container || !picks) return;

        const html = picks.map(pick => {
            const isPositive = pick.returnPct >= 0;
            const returnClass = isPositive ? 'positive' : 'negative';
            const arrow = isPositive ? '↑' : '↓';

            return `
                <div class="stock-pick ${returnClass}">
                    <span class="stock-symbol">${pick.symbol}</span>
                    <span class="stock-return">${arrow} ${pick.returnPct.toFixed(1)}%</span>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    /**
     * Update a stat card
     */
    updateStatCard(id, value, suffix = '', subValue = '') {
        const element = document.getElementById(id);
        if (!element) return;

        const formattedValue = typeof value === 'number' ? value.toFixed(2) : value;
        element.innerHTML = `${formattedValue}${suffix}${subValue ? `<span class="stat-sub">${subValue}</span>` : ''}`;

        // Add color class based on value
        element.classList.remove('positive', 'negative');
        if (typeof value === 'number') {
            element.classList.add(value >= 0 ? 'positive' : 'negative');
        }
    }

    /**
     * Reset the simulation
     */
    reset() {
        // Hide results
        document.getElementById('resultsSection')?.classList.add('hidden');

        // Destroy charts
        this.chartManager.destroyAll();

        // Reset form
        document.getElementById('investment').value = 10000;
        document.getElementById('numMonkeys').value = 50;
        document.getElementById('numMonkeysValue').textContent = '50';

        this.setupDateInputs();
    }

    /**
     * Show loading state
     */
    showLoading(message = 'Loading...') {
        this.isLoading = true;
        const loadingEl = document.getElementById('loadingState');
        if (loadingEl) {
            loadingEl.classList.remove('hidden');
            loadingEl.querySelector('p').textContent = message;
        }

        const runBtn = document.getElementById('runSimulation');
        if (runBtn) runBtn.disabled = true;
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        this.isLoading = false;
        document.getElementById('loadingState')?.classList.add('hidden');

        const runBtn = document.getElementById('runSimulation');
        if (runBtn) runBtn.disabled = false;
    }

    /**
     * Show error message
     */
    showError(message) {
        alert(message); // Simple for now, could be improved to a toast
    }

    /**
     * Trigger confetti animation
     */
    triggerConfetti() {
        // Create confetti elements
        const colors = ['#FFD700', '#00C853', '#FF4081', '#00BCD4', '#FF5722'];
        const container = document.body;

        for (let i = 0; i < 100; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.cssText = `
                    position: fixed;
                    width: 10px;
                    height: 10px;
                    background: ${colors[Math.floor(Math.random() * colors.length)]};
                    left: ${Math.random() * 100}vw;
                    top: -10px;
                    opacity: 1;
                    border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
                    pointer-events: none;
                    z-index: 9999;
                    animation: confetti-fall 3s ease-out forwards;
                `;
                container.appendChild(confetti);

                setTimeout(() => confetti.remove(), 3000);
            }, i * 20);
        }
    }
}

// Add confetti keyframes if not exists
if (!document.getElementById('confetti-styles')) {
    const style = document.createElement('style');
    style.id = 'confetti-styles';
    style.textContent = `
        @keyframes confetti-fall {
            to {
                transform: translateY(100vh) rotate(720deg);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});
