# Idea

I kept seeing the same joke about Jim Cramer’s stock picks on social media. Whatever Cramer predicted, the opposite would happen.

<img width="421" height="475" alt="image" src="https://github.com/user-attachments/assets/d556dd71-a49a-4101-84b1-72ade6f7e068" />

<img width="1439" height="1708" alt="image" src="https://github.com/user-attachments/assets/aea366a9-8bd0-47f7-8e7b-306600fb865f" />


I usually scrolled past. Then I saw a post saying Cramer had warned people away from Nvidia just before the stock jumped 30% overnight.

That was the last straw. I had to see if the memes were right. Would doing the opposite of what Cramer recommended actually make money? And could it beat simply buying and holding SPY, an ETF that tracks the S&P 500?

*Results are at the end of this document.*

---
# Creating the test

## Creating the portfolios

### The Jim Cramer portfolio

I started with an Excel spreadsheet of Jim Cramer’s stock calls from the past ten years.

To evaluate the calls, I used ChatGPT to label each call by ticker, direction, strength, call type, and reported recommendation. I collected the data in an Excel table.

- *Jim Cramer Stock Calls 2016-2026.xlsx*

<img width="3420" height="1602" alt="image" src="https://github.com/user-attachments/assets/ac7306d5-c149-4e24-8e5b-a00a923471b7" />
<img width="1458" height="808" alt="image" src="https://github.com/user-attachments/assets/5b5b9262-f742-4852-8deb-a9660c7b6eee" />


It turns out, he made a LOT of calls. The list contained more than 24,000 calls over ten years.

Because there were so many, I filtered the list for strong buy or sell recommendations. The new Excel file contains the 1,000 calls that ChatGPT identified as the clearest buy or sell recommendations.

- *Jim Cramer Top 1000 Buy and Sell Calls.xlsx*

I used both lists to build portfolios, one based on all of Cramer’s calls and one based on the 1,000 clearest.

### The SPY comparison

I used ten years of daily closing prices through November 26, 2026, to create the SPY comparison. I combined the prices in an Excel table that the program uses as a reference.

- *SPY_Total_Return_2016-2026.csv*

---

## The program itself

I wanted the program to do at least three things.

1. Run as a lightweight website on GitHub Pages.
2. Show each portfolio’s starting and ending values and how many days it gained or lost value.
3. Show an interactive graph of each portfolio’s returns, along with metrics like the Sharpe ratio and compound annual growth rate (CAGR).

I created five portfolios to test.

1. A buy-and-hold SPY portfolio
2. A portfolio following Cramer’s 1,000 clearest stock calls from the past ten years
3. A portfolio following all of his stock calls from the same period
4. A portfolio doing the opposite of his 1,000 clearest calls
5. A portfolio doing the opposite of all his calls

To create the portfolios, I had to find the price changes for all 2,471 tickers Cramer mentioned. Daily closing prices aren’t perfect for a portfolio simulation, but I thought they were accurate enough for this ten-year test. To upload the data to GitHub, I split it into Excel files smaller than 25 MB each. Together, the files contain more than 700,000 daily closing prices.

- *Cramer Daily Stock Prices 2016-2018.xlsx*
- *Cramer Daily Stock Prices 2019-2020.xlsx*
- *Cramer Daily Stock Prices 2021-2022.xlsx*
- *Cramer Daily Stock Prices 2023-2024.xlsx*
- *Cramer Daily Stock Prices 2025-2026.xlsx*

I also added some calls I’d missed on the first pass to fix flat spots in the portfolio charts.

- *Cramer Archive Backfill.csv*

The first version was ready.

<img width="2670" height="1730" alt="image" src="https://github.com/user-attachments/assets/c11b8e1e-ae6d-4f03-8c2f-e3706551420a" />

### Refining the program

I added a few features to make the portfolios easier to compare.

- I thought a portfolio invested entirely in SPY was unrealistic, so I also added a 60/40 portfolio.
- I added calculations for maximum drawdown, longest drawdown, volatility, and the Calmar ratio.
- To equalise the time each portfolio spends in the market, I added a button that lets each portfolio hold SPY on days when it would otherwise hold cash.
- For fun, I also added an option to export the graph.

# Results

Over the full ten years, the memes got it wrong. Following Cramer’s calls produced higher returns than doing the opposite. Buying and holding SPY still beat the Cramer portfolios, even when they held SPY on days they would otherwise have held cash.

<img width="2400" height="1080" alt="image" src="https://github.com/user-attachments/assets/15265475-0d73-4059-adf6-ac48529cdbea" />

The final year was an interesting exception. The portfolio that did the opposite of Cramer’s 1,000 clearest calls narrowly beat SPY when it invested its spare cash in SPY.

<img width="2400" height="1080" alt="image" src="https://github.com/user-attachments/assets/b5ac47f3-4621-4761-9579-89a5feaa8abc" />

Over the full ten years, Cramer’s trades still trailed a buy-and-hold SPY strategy on average. Even when the Cramer portfolios held SPY on days they would otherwise have held cash, they still finished behind SPY.

<img width="2400" height="1080" alt="image" src="https://github.com/user-attachments/assets/93688c9b-b41b-4fc4-afc7-3a5e419ae949" />

The holding period also mattered. Of the holding periods I tested, 60 trading sessions produced the highest return over the full ten years. Both shorter and longer holding periods produced lower returns.

<img width="2240" height="1536" alt="image" src="https://github.com/user-attachments/assets/d4704092-210a-4658-8b21-796a62f20c25" />

### Did Cramer’s advice sometimes work?

Over one, three, and five years, Cramer’s calls did well compared with SPY and a global 60/40 portfolio. With a holding period of 60 trading sessions, the Cramer portfolio came close to matching SPY’s returns and had higher Sharpe and Calmar ratios.

<img width="2480" height="1240" alt="image" src="https://github.com/user-attachments/assets/11a95865-0636-4dac-a903-6f03b7ab8976" />

<img width="2320" height="1380" alt="image" src="https://github.com/user-attachments/assets/4b303460-5fe9-4bbb-81fe-596a278b4b1b" />

All in all, winning with Cramer requires knowing the optimal holding period and getting lucky with market timing.

### In conclusion

After testing more than 24,000 calls, I’d still have done better over those ten years by holding SPY. I’ll keep scrolling past the memes ... and holding SPY.
