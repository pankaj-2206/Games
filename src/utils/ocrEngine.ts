// OCR Sudoku Scanner Engine (TypeScript)
import { createWorker } from 'tesseract.js';

export interface ScanProgress {
  status: 'idle' | 'initializing' | 'scanning' | 'done' | 'error';
  progress: number; // 0 to 100
  message: string;
}

// Slices a canvas containing a Sudoku board into 81 cells and runs OCR on the filled ones
export async function scanSudokuCanvas(
  canvas: HTMLCanvasElement,
  onProgress: (progress: ScanProgress) => void
): Promise<number[][]> {
  const grid: number[][] = Array(9).fill(null).map(() => Array(9).fill(0));
  let worker: any = null;

  try {
    onProgress({
      status: 'initializing',
      progress: 5,
      message: 'Initializing OCR engine (loading Tesseract)...'
    });

    // Create a worker for OCR
    worker = await createWorker('eng');

    // Configure worker to only detect single digits 1-9
    await worker.setParameters({
      tessedit_char_whitelist: '123456789',
      tessedit_pageseg_mode: '10', // PSM 10: Treat the image as a single character
    });

    const cellWidth = canvas.width / 9;
    const cellHeight = canvas.height / 9;

    // Create a temporary canvas for cell pre-processing
    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = 40;
    cellCanvas.height = 40;
    const cellCtx = cellCanvas.getContext('2d');
    if (!cellCtx) throw new Error('Could not create cell canvas context');

    // First, scan cells to see which ones contain a digit (non-empty)
    const activeCells: { r: number; c: number; dataUrl: string }[] = [];

    onProgress({
      status: 'scanning',
      progress: 10,
      message: 'Slicing and filtering empty cells...'
    });

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        // Source crop coordinates
        const sx = c * cellWidth;
        const sy = r * cellHeight;

        // Crop inside the cell to avoid border lines
        // We crop by 15% on each side
        const insetX = cellWidth * 0.15;
        const insetY = cellHeight * 0.15;
        const cropW = cellWidth - 2 * insetX;
        const cropH = cellHeight - 2 * insetY;

        // Draw to temporary 40x40 canvas
        cellCtx.fillStyle = '#FFFFFF';
        cellCtx.fillRect(0, 0, 40, 40);
        cellCtx.drawImage(
          canvas,
          sx + insetX,
          sy + insetY,
          cropW,
          cropH,
          2,
          2,
          36,
          36
        );

        // Preprocess cell: convert to grayscale and threshold
        const imgData = cellCtx.getImageData(0, 0, 40, 40);
        const data = imgData.data;

        let darkPixels = 0;
        // Simple binarization (thresholding) & dark pixel count
        for (let i = 0; i < data.length; i += 4) {
          const red = data[i];
          const green = data[i + 1];
          const blue = data[i + 2];
          const brightness = 0.299 * red + 0.587 * green + 0.114 * blue;

          // Convert to pure black or white (high contrast helps OCR)
          const finalVal = brightness < 140 ? 0 : 255;
          data[i] = finalVal;
          data[i + 1] = finalVal;
          data[i + 2] = finalVal;

          if (finalVal === 0) {
            darkPixels++;
          }
        }
        cellCtx.putImageData(imgData, 0, 0);

        // Check if there is enough content inside the cell.
        // A cell with a digit will typically have a cluster of black pixels (e.g. > 1% or ~20-30 pixels out of 1600)
        // If it's a solid white cell, darkPixels will be close to 0.
        if (darkPixels > 18) {
          activeCells.push({
            r,
            c,
            dataUrl: cellCanvas.toDataURL('image/png')
          });
        }
      }
    }

    // Process cells with OCR sequentially or in small batches
    const totalActive = activeCells.length;
    if (totalActive === 0) {
      onProgress({
        status: 'done',
        progress: 100,
        message: 'No digits detected. Please edit cells manually!'
      });
      await worker.terminate();
      return grid;
    }

    for (let i = 0; i < totalActive; i++) {
      const cell = activeCells[i];
      
      onProgress({
        status: 'scanning',
        progress: 15 + Math.floor((i / totalActive) * 80),
        message: `Recognizing digit in cell R${cell.r + 1}C${cell.c + 1}...`
      });

      try {
        const { data: { text } } = await worker.recognize(cell.dataUrl);
        const cleanText = text.replace(/[^1-9]/g, '').trim();
        if (cleanText.length > 0) {
          const digit = parseInt(cleanText[0], 10);
          if (digit >= 1 && digit <= 9) {
            grid[cell.r][cell.c] = digit;
          }
        }
      } catch (err) {
        console.error(`OCR failed for cell R${cell.r+1}C${cell.c+1}:`, err);
      }
    }

    onProgress({
      status: 'done',
      progress: 100,
      message: 'Grid scanning complete! Please review and adjust the numbers.'
    });

    await worker.terminate();
    return grid;

  } catch (error: any) {
    console.error('OCR engine error:', error);
    onProgress({
      status: 'error',
      progress: 100,
      message: `Failed to initialize scanner: ${error?.message || 'Check network / browser compatibility'}. You can still create games manually!`
    });
    
    if (worker) {
      try {
        await worker.terminate();
      } catch (e) {}
    }
    
    return grid;
  }
}
