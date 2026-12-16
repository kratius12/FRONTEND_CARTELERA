// src/components/html2pdfLoader.js
// html2pdf (~1 MB) solo se descarga la primera vez que alguien pide un PDF,
// en lugar de cargarse en cada página desde index.html. Misma versión y CDN.

const HTML2PDF_URL = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";

let loading = null;

export function loadHtml2pdf() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = HTML2PDF_URL;
            script.async = true;
            script.onload = () => resolve(window.html2pdf);
            script.onerror = () => {
                loading = null; // permite reintentar si falló la red
                script.remove();
                reject(new Error("No se pudo cargar el generador de PDF."));
            };
            document.head.appendChild(script);
        });
    }
    return loading;
}

// Genera y descarga el PDF de un elemento con las opciones de html2pdf
export async function savePdf(element, options) {
    if (!element) return false;
    try {
        const html2pdf = await loadHtml2pdf();
        await html2pdf().from(element).set(options).save();
        return true;
    } catch (error) {
        alert(error.message || "No se pudo generar el PDF.");
        return false;
    }
}
