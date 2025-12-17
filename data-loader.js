/**
 * Data Loader Module
 * Handles loading and parsing of stock data
 * Uses all_stocks_5yr.csv for multi-stock historical data
 */

class DataLoader {
    constructor() {
        this.stocksData = null;      // All stocks historical data
        this.stocksList = null;      // List of unique stock symbols
        this.stocksBySymbol = {};    // Grouped by symbol for quick lookup
        this.dateRange = { min: null, max: null };
        this.isLoaded = false;
    }

    /**
     * Load the multi-stock dataset
     */
    async loadData() {
        try {
            console.log('Loading stock data...');

            // Load all_stocks_5yr.csv
            const response = await fetch('all_stocks_5yr.csv');
            if (!response.ok) {
                throw new Error('Failed to load all_stocks_5yr.csv');
            }

            const csvText = await response.text();
            this.stocksData = this.parseStocksCSV(csvText);

            // Group by symbol for quick lookups
            this.groupBySymbol();

            // Calculate date range
            this.calculateDateRange();

            this.isLoaded = true;

            console.log(`Loaded ${this.stocksData.length} data points`);
            console.log(`Found ${this.stocksList.length} unique stocks`);
            console.log(`Date range: ${this.formatDateForInput(this.dateRange.min)} to ${this.formatDateForInput(this.dateRange.max)}`);

            return {
                stocksData: this.stocksData,
                stocksList: this.stocksList,
                dateRange: this.dateRange
            };
        } catch (error) {
            console.error('Error loading data:', error);
            throw error;
        }
    }

    /**
     * Parse all_stocks_5yr.csv
     * Format: date,open,high,low,close,volume,Name
     */
    parseStocksCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const data = [];

        // Skip header
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const values = line.split(',');
            if (values.length < 7) continue;

            const dateStr = values[0];
            const open = parseFloat(values[1]);
            const high = parseFloat(values[2]);
            const low = parseFloat(values[3]);
            const close = parseFloat(values[4]);
            const volume = parseInt(values[5]);
            const symbol = values[6]?.trim();

            // Skip invalid rows
            if (!dateStr || !symbol || isNaN(close) || close <= 0) continue;

            const date = this.parseDate(dateStr);
            if (!date) continue;

            data.push({
                Date: date,
                Open: open,
                High: high,
                Low: low,
                Close: close,
                Volume: volume,
                Symbol: symbol
            });
        }

        // Sort by date
        data.sort((a, b) => a.Date - b.Date);

        return data;
    }

    /**
     * Parse date string (YYYY-MM-DD format)
     */
    parseDate(dateStr) {
        if (!dateStr) return null;

        const parts = dateStr.split('-');
        if (parts.length !== 3) return null;

        const year = parseInt(parts[0]);
        const month = parseInt(parts[1]) - 1;
        const day = parseInt(parts[2]);

        return new Date(year, month, day);
    }

    /**
     * Group data by stock symbol
     */
    groupBySymbol() {
        this.stocksBySymbol = {};

        this.stocksData.forEach(row => {
            if (!this.stocksBySymbol[row.Symbol]) {
                this.stocksBySymbol[row.Symbol] = [];
            }
            this.stocksBySymbol[row.Symbol].push(row);
        });

        // Get unique stock list
        this.stocksList = Object.keys(this.stocksBySymbol).sort();
    }

    /**
     * Calculate the min and max dates
     */
    calculateDateRange() {
        if (!this.stocksData || this.stocksData.length === 0) return;

        // Use reduce instead of spread to avoid stack overflow with 619K items
        let minDate = this.stocksData[0].Date;
        let maxDate = this.stocksData[0].Date;

        for (let i = 1; i < this.stocksData.length; i++) {
            const date = this.stocksData[i].Date;
            if (date < minDate) minDate = date;
            if (date > maxDate) maxDate = date;
        }

        this.dateRange.min = minDate;
        this.dateRange.max = maxDate;
    }

    /**
     * Get data for a specific stock within date range
     */
    getStockData(symbol, startDate, endDate) {
        const data = this.stocksBySymbol[symbol] || [];
        return data.filter(d => d.Date >= startDate && d.Date <= endDate);
    }

    /**
     * Get random stocks from the list
     */
    getRandomStocks(count = 5) {
        if (!this.stocksList || this.stocksList.length === 0) return [];

        const shuffled = [...this.stocksList].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, Math.min(count, shuffled.length));
    }

    /**
     * Get all data within a date range (for index calculation)
     */
    getMarketData(startDate, endDate) {
        if (!this.stocksData) return [];
        return this.stocksData.filter(d => d.Date >= startDate && d.Date <= endDate);
    }

    /**
     * Calculate "market index" as average of all stocks
     */
    getIndexData(startDate, endDate) {
        const marketData = this.getMarketData(startDate, endDate);

        // Group by date and calculate average close price
        const byDate = {};
        marketData.forEach(row => {
            const dateKey = row.Date.toISOString().split('T')[0];
            if (!byDate[dateKey]) {
                byDate[dateKey] = { Date: row.Date, prices: [] };
            }
            byDate[dateKey].prices.push(row.Close);
        });

        // Convert to array with average prices
        const indexData = Object.values(byDate).map(d => ({
            Date: d.Date,
            Close: d.prices.reduce((a, b) => a + b, 0) / d.prices.length
        }));

        // Sort by date
        indexData.sort((a, b) => a.Date - b.Date);

        return indexData;
    }

    /**
     * Get a random date range of specified length (in trading days)
     */
    getRandomDateRange(minDays = 252, maxDays = 1260) {
        if (!this.stocksData || this.stocksData.length === 0) return null;

        // Get unique dates
        const uniqueDates = [...new Set(this.stocksData.map(d => d.Date.toISOString().split('T')[0]))]
            .sort()
            .map(d => new Date(d));

        const totalDays = uniqueDates.length;
        const rangeDays = Math.floor(Math.random() * (maxDays - minDays + 1)) + minDays;

        if (totalDays < rangeDays) {
            return {
                start: uniqueDates[0],
                end: uniqueDates[totalDays - 1]
            };
        }

        const maxStartIndex = totalDays - rangeDays;
        const startIndex = Math.floor(Math.random() * maxStartIndex);
        const endIndex = startIndex + rangeDays - 1;

        return {
            start: uniqueDates[startIndex],
            end: uniqueDates[endIndex]
        };
    }

    /**
     * Format date for input elements
     */
    formatDateForInput(date) {
        if (!date) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
}

// Export as global
window.DataLoader = DataLoader;
