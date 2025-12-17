# 🐒 Monkey of Wall Street

> Can a blindfolded monkey throwing darts at stock listings beat the market?

A web-based simulation inspired by Burton Malkiel's famous quote from *A Random Walk Down Wall Street*. This app lets monkeys randomly pick stocks from the S&P 500 and compares their performance against the market index.

![Monkey of Wall Street Screenshot](screenshot.png)

## ✨ Features

- **Real Stock Data** - Uses 619,000+ rows of historical S&P 500 stock prices (2013-2018)
- **True Stock Picking** - Monkeys randomly select 3-8 actual stocks (AAPL, GOOGL, AMZN, etc.)
- **Visual Results** - See picked stocks with individual returns, performance charts, and win rates
- **Date Randomizer** - Test different market conditions with random date ranges
- **Enterprise UI** - Clean, professional, light-mode design

## 🚀 Getting Started

### Prerequisites

- Node.js (for serving the app)

### Installation

```bash
# Clone the repository
git clone https://github.com/bayuaji13/monkey-of-wallstreet.git

# Navigate to project directory
cd monkey-of-wallstreet

# Serve the app
npx serve -p 3000
```

Open http://localhost:3000 in your browser.

## 📊 How It Works

1. **Load Data** - App loads 619K rows of historical stock prices
2. **Pick Stocks** - Each monkey randomly selects 3-8 stocks
3. **Calculate Returns** - Based on actual historical closing prices
4. **Compare** - Results show how many monkeys beat the market index

## 🎯 The Theory

> "A blindfolded monkey throwing darts at a newspaper's financial pages could select a portfolio that would do just as well as one carefully selected by experts."
> — Burton Malkiel

This simulation demonstrates the Efficient Market Hypothesis and why index funds often outperform actively managed portfolios.

## 📁 Project Structure

```
monkey-of-wallstreet/
├── index.html        # Main HTML
├── index.css         # Enterprise light-mode styling
├── app.js            # Application logic
├── data-loader.js    # CSV data loading
├── simulation.js     # Stock picking simulation
├── charts.js         # Chart.js visualizations
├── all_stocks_5yr.csv # Stock price data (CC0)
└── screenshot.png    # App screenshot
```

## 📄 Data Attribution

The stock price data (`all_stocks_5yr.csv`) is sourced from [Kaggle](https://www.kaggle.com/datasets/camnugent/sandp500) and is licensed under **CC0: Public Domain**.

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

**Copyright (c) 2024 bayuaji13 (bayu.xiii@gmail.com)**

## 🙏 Acknowledgments

- Burton Malkiel for the original "Random Walk" theory
- [Chart.js](https://www.chartjs.org/) for beautiful charts
- S&P 500 historical data contributors

---

Made with 🐒 by [bayuaji13](https://github.com/bayuaji13)
