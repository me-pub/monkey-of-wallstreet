/**
 * Charts Module
 * Handles Chart.js visualization - Enterprise Light Mode
 */

class ChartManager {
    constructor() {
        this.performanceChart = null;
        this.distributionChart = null;
        this.winRateChart = null;

        // Chart.js default configuration - Light Mode
        Chart.defaults.color = '#64748b';
        Chart.defaults.borderColor = '#e2e8f0';
        Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
    }

    /**
     * Create or update the performance line chart
     */
    renderPerformanceChart(indexResult, monkeyResults, maxMonkeysToShow = 10) {
        const ctx = document.getElementById('performanceChart').getContext('2d');

        // Destroy existing chart FIRST
        if (this.performanceChart) {
            this.performanceChart.destroy();
            this.performanceChart = null;
        }

        // Prepare datasets
        const datasets = [];

        // Index line (prominent)
        datasets.push({
            label: 'Index (Buy & Hold)',
            data: indexResult.dailyValues.map(d => ({ x: d.date, y: d.value })),
            borderColor: '#2196F3',
            backgroundColor: 'rgba(33, 150, 243, 0.1)',
            borderWidth: 3,
            fill: false,
            pointRadius: 0,
            tension: 0.1,
            order: 0
        });

        // Sample monkey results to avoid clutter - show fewer monkeys
        const sampled = this.sampleArray(monkeyResults, maxMonkeysToShow);

        sampled.forEach((monkey, i) => {
            const isWinner = monkey.returnPct > indexResult.returnPct;
            datasets.push({
                label: `Monkey ${i + 1}`,
                data: monkey.dailyValues.map(d => ({ x: d.date, y: d.value })),
                borderColor: isWinner ? 'rgba(0, 200, 83, 0.5)' : 'rgba(255, 82, 82, 0.4)',
                backgroundColor: 'transparent',
                borderWidth: 1.5,
                fill: false,
                pointRadius: 0,
                tension: 0.1,
                order: 1
            });
        });

        this.performanceChart = new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 500 // Faster animation
                },
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            filter: (item) => item.text === 'Index (Buy & Hold)',
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        enabled: true,
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: $${context.parsed.y.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            displayFormats: {
                                month: 'MMM yyyy'
                            }
                        },
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Portfolio Value ($)'
                        },
                        ticks: {
                            callback: (value) => '$' + value.toLocaleString()
                        }
                    }
                }
            }
        });
    }

    /**
     * Create the return distribution histogram
     */
    renderDistributionChart(monkeyResults, indexReturn) {
        const ctx = document.getElementById('distributionChart').getContext('2d');

        // Destroy existing chart
        if (this.distributionChart) {
            this.distributionChart.destroy();
            this.distributionChart = null;
        }

        // Calculate histogram buckets
        const returns = monkeyResults.map(m => m.returnPct);
        const numBuckets = 12;
        const min = Math.min(...returns);
        const max = Math.max(...returns);
        const bucketSize = (max - min) / numBuckets;

        const buckets = Array(numBuckets).fill(0);
        const labels = [];
        const backgroundColors = [];

        for (let i = 0; i < numBuckets; i++) {
            const bucketMin = min + (i * bucketSize);
            const bucketMax = bucketMin + bucketSize;
            const midpoint = (bucketMin + bucketMax) / 2;
            labels.push(`${bucketMin.toFixed(0)}%`);

            const beatsIndex = midpoint > indexReturn;
            backgroundColors.push(beatsIndex ? 'rgba(0, 200, 83, 0.7)' : 'rgba(255, 82, 82, 0.7)');

            returns.forEach(r => {
                if ((r >= bucketMin && r < bucketMax) || (i === numBuckets - 1 && r === max)) {
                    buckets[i]++;
                }
            });
        }

        this.distributionChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Number of Monkeys',
                    data: buckets,
                    backgroundColor: backgroundColors,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 500
                },
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Return (%)'
                        },
                        grid: {
                            display: false
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Count'
                        },
                        beginAtZero: true
                    }
                }
            }
        });
    }

    /**
     * Create the win rate pie chart
     */
    renderWinRateChart(stats) {
        const ctx = document.getElementById('winRateChart').getContext('2d');

        // Destroy existing chart
        if (this.winRateChart) {
            this.winRateChart.destroy();
            this.winRateChart = null;
        }

        const winners = stats.monkeysBeatingIndex;
        const losers = stats.totalMonkeys - winners;

        this.winRateChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Beat Index', 'Lost to Index'],
                datasets: [{
                    data: [winners, losers],
                    backgroundColor: [
                        'rgba(0, 200, 83, 0.8)',
                        'rgba(255, 82, 82, 0.8)'
                    ],
                    borderColor: [
                        'rgba(0, 200, 83, 1)',
                        'rgba(255, 82, 82, 1)'
                    ],
                    borderWidth: 2,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 500
                },
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const pct = ((context.raw / stats.totalMonkeys) * 100).toFixed(1);
                                return `${context.label}: ${context.raw} (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Utility: Sample array to reduce items shown
     */
    sampleArray(arr, maxItems) {
        if (arr.length <= maxItems) return arr;

        const step = Math.floor(arr.length / maxItems);
        const sampled = [];
        for (let i = 0; i < arr.length && sampled.length < maxItems; i += step) {
            sampled.push(arr[i]);
        }
        return sampled;
    }

    /**
     * Destroy all charts
     */
    destroyAll() {
        if (this.performanceChart) {
            this.performanceChart.destroy();
            this.performanceChart = null;
        }
        if (this.distributionChart) {
            this.distributionChart.destroy();
            this.distributionChart = null;
        }
        if (this.winRateChart) {
            this.winRateChart.destroy();
            this.winRateChart = null;
        }
    }
}

// Export as global
window.ChartManager = ChartManager;
