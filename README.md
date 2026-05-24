# Family Sudoku (WNTBD)

A premium, interactive Sudoku application designed to help players learn, play, and solve Sudoku puzzles using advanced modern techniques. 

Live App: [https://pankaj-2206.github.io/Games/](https://pankaj-2206.github.io/Games/)

---

## 🌟 Key Features

### 1. **Advanced Sudoku Tutor & Hint Engine**
- **Logical Deductions**: Get instant hints with complete step-by-step explanations rather than just revealing numbers.
- **Advanced Techniques Supported**:
  - **Naked & Hidden Singles**
  - **Naked Pairs / Triples / Quads** (in Rows, Columns, and Boxes)
  - **Pointing Pairs / Triples** (Box-Row and Box-Column reductions)
  - **Box-Line Reductions** (Claiming candidates)
- **Deep Consequence Tracing**: Explains how eliminating a candidate from one cell immediately triggers a chain of events that solves another cell (second-order logic).

### 2. **Custom Puzzle Builder with OCR Scanner**
- **Visual Board Creator**: Build your own puzzles manually.
- **Image-to-Board Scanner**: Upload or paste a screenshot of any Sudoku puzzle from other apps/websites. 
- **OCR Integration**: Powered by `Tesseract.js` to automatically extract the digits.
- **Image Calibration**: Fine-tune the grid alignment and grid borders using live preview sliders to ensure 100% scanning accuracy.

### 3. **Interactive Sudoku Masterclass**
- Visual guides and explanations of intermediate and advanced Sudoku solving strategies (Naked/Hidden Singles, Pointing Pairs, Claiming, X-Wing).
- Live grid examples designed with custom color indicators and contrast to easily follow the logic.

### 4. **User-Centric Design**
- Fully responsive layout that adapts to desktops, tablets, and phones.
- Sleek modern dark mode interface with clean borders.
- Ability to view, highlight, and toggle cell candidates/pencil marks.
- "Reveal Cell" option to immediately show the answer for the selected target cell.

---

## 🛠️ Technology Stack

- **Framework**: React 19 (TypeScript)
- **Bundler**: Vite
- **OCR Library**: Tesseract.js
- **Styling**: Modern CSS3 (Variables, Flexbox, Grid)
- **Icons**: Lucide React
- **Deployment**: GitHub Pages (`gh-pages`)

---

## 🚀 Running Locally

1. **Clone the repository**:
   ```bash
   git clone https://github.com/pankaj-2206/Games.git
   cd Games
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Build the application**:
   ```bash
   npm run build
   ```

---

## 🖥️ Deploying Updates

To deploy changes to GitHub Pages, run:
```bash
npm run deploy
```
This will automatically build the project and push the bundle in `dist` to the `gh-pages` branch.
