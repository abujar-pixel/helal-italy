# Italy Card Game (Bidding 7-9)

Italy Card Game is a standard 4-player, partnership-based trick-taking card game played with a standard 52-card deck. It features real-time multiplayer, smart AI bot seat-fillers, fully-synced server-authoritative state, browser audio synthesizer cues, and full Progressive Web App (PWA) offline installation capabilities, completely optimized for landscape touch-screens!

---

## 🃏 Game Rules & Specifications

### 1. Card Values & Hierarchy
* Played with a standard 52-card deck (13 cards dealt to each player).
* Teams are organized in a cross/partnership structure:
  - **Team 1**: Position 0 (Bottom/You) & Position 2 (Top/Partner)
  - **Team 2**: Position 1 (Right) & Position 3 (Left)
* Card Ranks follow the standard trick power sequence:
  `2 < 3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < J < Q < K < A`

### 2. Bidding Rules
* On game start, players are dealt 13 cards. Moving clockwise starting left of the dealer, each seat must make a bid evaluation.
* **Eligible Bids**: `7`, `8`, `9` or `Pass`.
* The minimum bid is 7 tricks. Each consecutive bid must exceed the current highest bid (e.g. if the previous bidder selected `7`, you can only bid `8` or `9`, or pass).
* **Defending Pass Safeguard**: If the first 3 consecutive players choose to Pass, the 4th (and final) player **CANNOT** pass. They must choose at least 7 tricks.
* Once all 4 players made an action, the highest bidder becomes the **Declarer**.

### 3. Trump Selection & Declaration
* The Declarer alone enters the Declaration overlay and designates the **Trump Suit** (Spades ♠, Hearts ♥, Diamonds ♦, or Clubs ♣) for that round.
* The game transition into the trick-playing phase.

### 4. Playing a Trick
* The Declarer starts/leads the first trick.
* Play proceeds clockwise around the table.
* **Follow-Suit Requirement**: Players **MUST** follow the suit led by the first card if they possess a card of that suit. Play validation is calculated server-side.
* If a player lacks any cards of the led suit, they may play any card (either discarding another suit or trumping).
* **Winning a Trick**: The trick is won by the highest card of the suit led, **UNLESS** a Trump card is played. In that case, the highest Trump card wins.
* The winner of a trick starts/leads the subsequent trick.

### 5. Scoring & Goals
At the end of all 13 tricks, round point adjustments are calculated relative to the bid contract:
* **The Bidding Team**:
  - If they met or exceeded their bid, they score `+bidAmount` points (e.g., if they bid 8 and won 9 tricks, they get `+8` points).
  - If they failed to meet their bid, they penalize `-bidAmount` points.
* **The Defending Team**:
  - If they won **5 or more tricks**, they score `+5` points.
  - If they won fewer than 5 tricks, they penalize `-5` points.
* **Target Scores**: Selectable point limit can be adjusted in the lobby: `30` points (default), `40` points, or `50` points. First team to reach the target wins the game!

---

## 🤖 Smart AI Bot Logic
If seats are empty or a human player disconnects, smart AI Bots fill the seats to keep play flawless:
* **Bidding Strength Evaluation**: Bots sum up the counts of card suits and high-card indices in their hands to evaluate whether to bid or pass.
* **Trump Suit Designation**: Bots select the suit they hold the highest card count of.
* **Cooperative Play**: Bots evaluate whether their human or AI partner is currently winning the trick. If the partner is already winning, the bot will play their lowest-value card to save power. If the opponent is winning, the bot will evaluate if they can beat the opponent with a higher card or by trumping, playing the lowest possible winning choice.

---

## 🛠️ PWA Mobile Installation (Aero Desktop & iOS/Android)
The game is built with progressive mobile capabilities:
1. **Manifest Standalone**: Fullscreen standalone viewing with lock-in landscape enforces.
2. **Offline caching Service Worker**: Fast load and caching of core styles, components, and sockets.
3. To install:
   - **Android/Chrome**: Tap the "Add to Home Screen" banner or select "Install App" in the address bar.
   - **iOS/Safari**: Tap the "Share" action box, and select "Add to Home Screen".

---

## 🚀 Local Run, Sandbox Dev, or Live Deployments
Running inside full-stack NodeJS environment:
```bash
# 1. Install required packages
npm install

# 2. Run local development containing hot-reload & Vite express middleware
npm run dev

# 3. Build optimized static assets and bundle TS server
npm run build

# 4. Start production standalone node build
npm start
```

---

## 🌐 Deploy to GitHub & Render.com

This application is fully responsive, optimized, and ready to deploy in two simple phases:

### Phase 1: Upload Your Code to GitHub
1. Create a new, blank repository on [GitHub](https://github.com/). Do not initialize it with a README, license, or gitignore (since we already have them).
2. Open a terminal in the project directory on your local machine and execute:
   ```bash
   # Initialize Git
   git init

   # Stage all files
   git add .

   # Commit files to local repository
   git commit -m "feat: initial commit of Helena Italy card game"

   # Rename primary branch to main
   git branch -M main

   # Add your GitHub remote repository link
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY_NAME.git

   # Push changes upward to GitHub
   git push -u origin main
   ```

### Phase 2: Host Live on Render.com
1. Register or Log in to [Render](https://render.com/).
2. Click the blue **New +** button in the dashboard and select **Web Service**.
3. Link your GitHub account and choose the repository you just pushed.
4. Set the following parameters on the configuration screen:
   - **Name**: `italy-card-game`
   - **Region**: Choose any region close to your primary audience (e.g., Oregon or Frankfurt).
   - **Branch**: `main`
   - **Runtime**: `Node` (Render will automatically detect the Node environment)
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: **Free** (select the free tier to host it completely free)
5. **Add Environment Variables** (Optional but highly recommended for top speed and optimization):
   - Under the **Advanced** section, click **Add Environment Variable**:
     - Key: `NODE_ENV`
     - Value: `production` (This puts Server and Vite in highly optimized cache/production serving mode)
6. Click **Deploy Web Service**. Render will provision a secure dynamic domain, download the code, install dependencies, run the optimized Vite asset builder, bundle the typescript server, and automatically listen to the assigned PORT!

