/**
 * Simulation Module
 * Handles monkey portfolio simulations vs index benchmark
 * Supports STOCK PICKING simulation with real historical stock data
 */

class MonkeySimulator {
    constructor(dataLoader) {
        this.dataLoader = dataLoader;
        this.maxChartPoints = 100;
    }

    /**
     * Run a full simulation with multiple monkeys
     */
    runSimulation(config) {
        const {
            startDate,
            endDate,
            investment,
            numMonkeys,
            strategy
        } = config;

        // Get index data (average of all stocks) as benchmark
        const indexData = this.dataLoader.getIndexData(startDate, endDate);

        if (indexData.length < 2) {
            throw new Error('Not enough data points in selected range');
        }

        // Calculate index benchmark (buy and hold)
        const indexResult = this.calculateIndexReturn(indexData, investment);

        // Run monkey simulations
        const monkeyResults = [];
        for (let i = 0; i < numMonkeys; i++) {
            const result = this.strategyStockPicking(startDate, endDate, investment, i + 1);
            monkeyResults.push(result);
        }

        // Calculate statistics
        const stats = this.calculateStatistics(indexResult, monkeyResults);

        return {
            indexResult,
            monkeyResults,
            stats,
            dateRange: { start: startDate, end: endDate }
        };
    }

    /**
     * Sample data array to max points for performance
     */
    sampleData(dataArray, maxPoints = this.maxChartPoints) {
        if (dataArray.length <= maxPoints) return dataArray;

        const step = Math.ceil(dataArray.length / maxPoints);
        const sampled = [];

        for (let i = 0; i < dataArray.length; i += step) {
            sampled.push(dataArray[i]);
        }

        if (sampled[sampled.length - 1] !== dataArray[dataArray.length - 1]) {
            sampled.push(dataArray[dataArray.length - 1]);
        }

        return sampled;
    }

    /**
     * Calculate buy-and-hold index return
     */
    calculateIndexReturn(data, investment) {
        const startPrice = data[0].Close;
        const endPrice = data[data.length - 1].Close;
        const shares = investment / startPrice;
        const finalValue = shares * endPrice;
        const returnPct = ((finalValue - investment) / investment) * 100;

        const allDailyValues = data.map(d => ({
            date: d.Date,
            value: shares * d.Close
        }));

        const dailyValues = this.sampleData(allDailyValues);

        return {
            initialInvestment: investment,
            finalValue,
            returnPct,
            dailyValues,
            label: 'Index (Avg. of All Stocks)'
        };
    }

    /**
     * STOCK PICKING STRATEGY
     * Monkey throws darts at the stock list and builds a portfolio
     */
    strategyStockPicking(startDate, endDate, investment, monkeyId) {
        // Monkey picks 3-8 random stocks
        const numPicks = Math.floor(Math.random() * 6) + 3;
        const pickedSymbols = this.dataLoader.getRandomStocks(numPicks);

        // Equal weight allocation
        const perStock = investment / pickedSymbols.length;

        // Calculate returns for each picked stock
        let totalFinalValue = 0;
        const stockDetails = [];
        const allDailyValues = {};

        pickedSymbols.forEach(symbol => {
            const stockData = this.dataLoader.getStockData(symbol, startDate, endDate);

            if (stockData.length < 2) {
                // Stock has no data in range, keep as cash
                totalFinalValue += perStock;
                stockDetails.push({
                    symbol,
                    allocation: perStock,
                    returnPct: 0,
                    finalValue: perStock,
                    noData: true
                });
                return;
            }

            // Calculate return for this stock
            const startPrice = stockData[0].Close;
            const endPrice = stockData[stockData.length - 1].Close;
            const shares = perStock / startPrice;
            const stockFinalValue = shares * endPrice;
            const stockReturnPct = ((stockFinalValue - perStock) / perStock) * 100;

            totalFinalValue += stockFinalValue;

            stockDetails.push({
                symbol,
                allocation: perStock,
                shares,
                startPrice,
                endPrice,
                returnPct: stockReturnPct,
                finalValue: stockFinalValue
            });

            // Track daily values
            stockData.forEach(d => {
                const dateKey = d.Date.toISOString().split('T')[0];
                if (!allDailyValues[dateKey]) {
                    allDailyValues[dateKey] = { date: d.Date, value: 0 };
                }
                allDailyValues[dateKey].value += shares * d.Close;
            });
        });

        const returnPct = ((totalFinalValue - investment) / investment) * 100;

        // Convert daily values to sorted array
        const dailyValuesArray = Object.values(allDailyValues)
            .sort((a, b) => a.date - b.date);

        const dailyValues = this.sampleData(dailyValuesArray);

        return {
            initialInvestment: investment,
            finalValue: totalFinalValue,
            returnPct,
            dailyValues,
            stockPicks: stockDetails,
            numStocks: pickedSymbols.length,
            strategy: 'stock-picking',
            monkeyId
        };
    }

    /**
     * Calculate aggregate statistics
     */
    calculateStatistics(indexResult, monkeyResults) {
        const monkeyReturns = monkeyResults.map(m => m.returnPct);
        const monkeysBeatingIndex = monkeyResults.filter(
            m => m.returnPct > indexResult.returnPct
        ).length;

        const sorted = [...monkeyReturns].sort((a, b) => a - b);

        const sum = monkeyReturns.reduce((a, b) => a + b, 0);
        const avg = sum / monkeyReturns.length;

        const squaredDiffs = monkeyReturns.map(r => Math.pow(r - avg, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / monkeyReturns.length;
        const stdDev = Math.sqrt(variance);

        // Find best monkey for stock picks display
        const bestMonkeyIdx = monkeyReturns.indexOf(Math.max(...monkeyReturns));
        const bestMonkey = monkeyResults[bestMonkeyIdx];

        // Find worst monkey
        const worstMonkeyIdx = monkeyReturns.indexOf(Math.min(...monkeyReturns));
        const worstMonkey = monkeyResults[worstMonkeyIdx];

        return {
            indexReturn: indexResult.returnPct,
            avgMonkeyReturn: avg,
            medianMonkeyReturn: sorted[Math.floor(sorted.length / 2)],
            minMonkeyReturn: sorted[0],
            maxMonkeyReturn: sorted[sorted.length - 1],
            stdDev,
            monkeysBeatingIndex,
            winRate: (monkeysBeatingIndex / monkeyResults.length) * 100,
            totalMonkeys: monkeyResults.length,
            percentile25: sorted[Math.floor(sorted.length * 0.25)],
            percentile75: sorted[Math.floor(sorted.length * 0.75)],
            bestMonkeyPicks: bestMonkey.stockPicks,
            worstMonkeyPicks: worstMonkey.stockPicks
        };
    }
}

// Export as global
window.MonkeySimulator = MonkeySimulator;
