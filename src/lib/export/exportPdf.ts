import { jsPDF } from "jspdf";

/**
 * Export canvas as PDF from image data URL
 * @param imageDataUrl - Data URL of the canvas image (from exportImage method)
 * @param width - Width of the canvas in pixels
 * @param height - Height of the canvas in pixels
 */
export async function exportCanvasAsPDF(
  imageDataUrl: string,
  width: number,
  height: number
): Promise<void> {
  const pdf = new jsPDF({
    orientation: width > height ? "landscape" : "portrait",
    unit: "px",
    format: [width, height],
  });

  pdf.addImage(imageDataUrl, "PNG", 0, 0, width, height);
  
  // Check if we're in Tauri environment
  const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
  
  if (isTauri) {
    // Use Tauri's dialog API
    try {
      const { save } = await import("@tauri-apps/plugin-dialog");
      const { writeFile } = await import("@tauri-apps/plugin-fs");
      
      const pdfBlob = pdf.output("blob");
      const arrayBuffer = await pdfBlob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Show system file save dialog
      const filePath = await save({
        defaultPath: "blackboard.pdf",
        filters: [
          {
            name: "PDF",
            extensions: ["pdf"],
          },
        ],
      });
      
      if (filePath) {
        await writeFile(filePath, uint8Array);
      }
    } catch (error) {
      console.error("Failed to save PDF using Tauri API:", error);
      // Fallback to blob download
      const pdfBlob = pdf.output("blob");
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "blackboard.pdf";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  } else {
    // Browser environment - use blob download
    const pdfBlob = pdf.output("blob");
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "blackboard.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
