const SONG_DB = [];

// Cargar index.html y generar lista de canciones
async function loadIndex() {
    const res = await fetch("index.html");
    const html = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const list = doc.querySelectorAll("li a");
    const datalist = document.getElementById("songlist");

    list.forEach(a => {
        const title = a.textContent.trim();
        const href = a.getAttribute("href");
        SONG_DB.push({ title, href });
        const opt = document.createElement("option");
        opt.value = title;
        datalist.appendChild(opt);
    });

    addRow();
    console.log(SONG_DB);
}

// Añadir fila de canción
function addRow() {
    const div = document.createElement("div");
    div.className = "song-row";
    div.innerHTML = `
        <input list="songlist" placeholder="Título canción">
        <button onclick="removeRow(this)">✕</button>
    `;
    document.getElementById("songs").appendChild(div);
}

// Quitar fila
function removeRow(btn) {
    btn.parentElement.remove();
}

// Buscar canción en SONG_DB
function findSong(title) {
    return SONG_DB.find(s => s.title === title);
}

// Quitar acordes: se eliminan las líneas que solo tienen acordes, con el
// mismo detector que usan las canciones (isChordLine, en acordes.js).
// Las líneas de letra se dejan intactas (antes se borraban palabras como
// "La", "Si" o "A" y quedaban restos como "#" en las líneas de acordes).
function removeChords(text) {
    return text
        .split("\n")
        .filter(line => line.trim() === "" || !isChordLine(line))
        .join("\n");
}

// Escapar texto para meterlo en el HTML del .doc
function escapeHtml(texto) {
    return texto
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

// Generar archivo TXT o DOC
async function generateFile() {
    const rows = document.querySelectorAll(".song-row input");
    const mode = document.querySelector("input[name=mode]:checked").value;
    const format = document.getElementById("format").value;

    if (format === "txt") {
        let content = "";
        for (const input of rows) {
            const title = input.value.trim();
            if (!title) continue;
            const song = findSong(title);
            if (!song) {
                alert("No encontrada: " + title);
                return;
            }
            const res = await fetch(song.href);
            const html = await res.text();
            const parser = new DOMParser();
            const sdoc = parser.parseFromString(html, "text/html");
            const h1 = sdoc.querySelector("h1.titulo");
            const pre = sdoc.querySelector("pre");
            if (!pre) continue;
            // El <h1> de la canción se rellena con JavaScript y en el HTML descargado
            // está vacío: se usa el título del índice
            const tituloCancion = song.title;

            content += tituloCancion + "\n";
            let text = pre.textContent;
            if (mode === "lyrics") text = removeChords(text);
            content += text + "\n\n";
        }

        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
        saveAs(blob, "cantoral.txt");
    } else { // Word (.doc)
        let html = "<html><head><meta charset='UTF-8'></head><body>";
        for (const input of rows) {
            const title = input.value.trim();
            if (!title) continue;
            const song = findSong(title);
            if (!song) {
                alert("No encontrada: " + title);
                return;
            }
            const res = await fetch(song.href);
            const htmlText = await res.text();
            const parser = new DOMParser();
            const sdoc = parser.parseFromString(htmlText, "text/html");
            const h1 = sdoc.querySelector("h1.titulo");
            const pre = sdoc.querySelector("pre");
            if (!pre) continue;
            // El <h1> de la canción se rellena con JavaScript y en el HTML descargado
            // está vacío: se usa el título del índice
            const tituloCancion = song.title;

            html += `<h1>${escapeHtml(tituloCancion)}</h1>`;
            let text = pre.textContent;
            if (mode === "lyrics") text = removeChords(text);
            html += `<pre>${escapeHtml(text)}</pre>`;
        }
        html += "</body></html>";
        const blob = new Blob([html], { type: "application/msword" });
        saveAs(blob, "cantoral.doc");
    }
}

// Hacer funciones globales y evento
window.addRow = addRow;
window.removeRow = removeRow;
document.getElementById("generate-btn").addEventListener("click", generateFile);

// Inicializar
loadIndex();
