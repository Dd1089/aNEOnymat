// --- CONSTANTES DE SUBSTITUTION ---
const MALE_NAMES = ["Jean", "Pierre", "Michel", "André", "Philippe", "Louis", "Alain", "Bernard", "Nicolas", "Julien", "Vincent", "David", "Laurent", "Christophe", "Stéphane"];
const FEMALE_NAMES = ["Marie", "Nathalie", "Monique", "Sylvie", "Catherine", "Isabelle", "Martine", "Françoise", "Valérie", "Christine", "Sophie", "Anne", "Chantal", "Laurence", "Véronique"];
const CITY_NAMES = ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Strasbourg", "Montpellier", "Bordeaux", "Lille", "Rennes", "Reims", "Le Havre", "Grenoble", "Dijon"];
const ALL_SUBSTITUTES = [...MALE_NAMES, ...FEMALE_NAMES, ...CITY_NAMES];
const MONTHS = { "janvier": 0, "février": 1, "fevrier": 1, "mars": 2, "avril": 3, "mai": 4, "juin": 5, "juillet": 6, "août": 7, "aout": 7, "septembre": 8, "octobre": 9, "novembre": 10, "décembre": 11 };

// --- SÉLECTION DES ÉLÉMENTS DU DOM ---
const inputTextarea = document.getElementById('inputText');
const subjectsTextarea = document.getElementById('subjectsTextarea');
const anonymesTextarea = document.getElementById('anonymesTextarea');
const outputTextarea = document.getElementById('outputText');
const detectGenerateBtn = document.getElementById('detectGenerateBtn');
const anonymizeToggleButton = document.getElementById('anonymizeToggleBtn');
const fileButton = document.getElementById('fileButton');
const importFileInput = document.getElementById('importFileInput');
const copyButton = document.getElementById('copyButton');

// --- VARIABLES D'ÉTAT ---
let isAnonymized = false;
let fileButtonState = 'import';
let detectionStep = 'detect';

// --- GESTION DU BOUTON COPIER ---
copyButton.addEventListener('click', () => {
    if (outputTextarea.value) {
        navigator.clipboard.writeText(outputTextarea.value).then(() => {
            const originalText = copyButton.innerHTML;
            copyButton.innerHTML = '✅ Copié !';
            copyButton.style.backgroundColor = '#10b981';
            setTimeout(() => {
                copyButton.innerHTML = originalText;
                copyButton.style.backgroundColor = '#6b7280';
            }, 2000);
        }).catch(err => {
            alert("Erreur lors de la copie.");
            console.error('Erreur de copie:', err);
        });
    }
});

// --- GESTION DES BOUTONS (ÉTAT) ---
function updateFileButton(state) {
    fileButton.innerHTML = state === 'save' ? '📥 Enregistrer .json' : '📤 Importer .json';
    fileButton.style.backgroundColor = state === 'save' ? '#10b981' : '#4b5563';
    fileButtonState = state;
}

function updateDetectionButton(state) {
    if (state === 'generate') {
        detectGenerateBtn.innerHTML = 'Générer les Anonymes';
        detectGenerateBtn.style.backgroundColor = '#f59e0b';
        detectionStep = 'generate';
    } else {
        detectGenerateBtn.innerHTML = 'Détecter les Sujets';
        detectGenerateBtn.style.backgroundColor = '#0d9488';
        detectionStep = 'detect';
    }
}

inputTextarea.addEventListener('input', () => {
    if (inputTextarea.value.trim() !== '' && fileButtonState === 'import') {
        updateFileButton('save');
    } else if (inputTextarea.value.trim() === '' && subjectsTextarea.value.trim() === '') {
        updateFileButton('import');
    }
    updateDetectionButton('detect');
});

// --- GESTION IMPORT / EXPORT JSON ---
fileButton.addEventListener('click', () => {
    if (fileButtonState === 'import') {
        importFileInput.click();
    } else {
        const dataToSave = {
            inputText: inputTextarea.value,
            subjects: subjectsTextarea.value,
            anonymes: anonymesTextarea.value,
            outputText: outputTextarea.value,
            isAnonymized: isAnonymized
        };
        const blob = new Blob([JSON.stringify(dataToSave, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'A-NEO-nymus_data.json';
        a.click();
        URL.revokeObjectURL(a.href);
    }
});

importFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            inputTextarea.value = data.inputText || '';
            subjectsTextarea.value = data.subjects || '';
            anonymesTextarea.value = data.anonymes || '';
            outputTextarea.value = data.outputText || '';
            updateAnonymizationState(data.isAnonymized || false);
            updateFileButton('save');
        } catch (error) { alert("Erreur lors de la lecture du fichier JSON."); }
    };
    reader.readAsText(file);
});

// --- LOGIQUE DE GÉNÉRATION ---
function getRandomElement(arr, exclude = null) {
    let element;
    if (arr.length < 2 && (arr.length === 0 || arr[0] === exclude)) return `${exclude}_alt`;
    do { element = arr[Math.floor(Math.random() * arr.length)]; } while (element === exclude);
    return element;
}

function parseAndShiftDate(dateString) {
    let day, month, year;
    dateString = dateString.toLowerCase();
    let match = dateString.match(/(\d{1,2})\s+([a-zû]+)\s+(\d{4})/);
    if (match && MONTHS[match[2]] !== undefined) {
        day = parseInt(match[1], 10); month = MONTHS[match[2]]; year = parseInt(match[3], 10);
    } else {
        match = dateString.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})|(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})/);
        if (!match) return null;
        if (match[1] !== undefined) { year = parseInt(match[1], 10); month = parseInt(match[2], 10) - 1; day = parseInt(match[3], 10); } 
        else { day = parseInt(match[4], 10); month = parseInt(match[5], 10) - 1; year = parseInt(match[6], 10); }
    }
    try {
        const date = new Date(year, month, day);
        date.setDate(date.getDate() + 200);
        const newDay = String(date.getDate()).padStart(2, '0');
        const newMonth = String(date.getMonth() + 1).padStart(2, '0');
        const newYear = date.getFullYear();
        return `${newDay}.${newMonth}.${newYear}`;
    } catch (e) { return null; }
}

function generateSubstitute(entity) {
    const shiftedDate = parseAndShiftDate(entity);
    if (shiftedDate) return shiftedDate;
    if (/^\d+$/.test(entity)) {
        const numDigits = entity.length;
        if (numDigits === 1) { let newDigit; do { newDigit = Math.floor(Math.random() * 10); } while (newDigit.toString() === entity); return newDigit.toString(); }
        const min = Math.pow(10, numDigits - 1);
        const max = Math.pow(10, numDigits) - 1;
        let newNumber;
        do { newNumber = Math.floor(Math.random() * (max - min + 1)) + min; } while (newNumber.toString() === entity);
        return newNumber.toString();
    }
    if (MALE_NAMES.includes(entity)) return getRandomElement(MALE_NAMES, entity);
    if (FEMALE_NAMES.includes(entity)) return getRandomElement(FEMALE_NAMES, entity);
    if (CITY_NAMES.includes(entity)) return getRandomElement(CITY_NAMES, entity);
    return getRandomElement(ALL_SUBSTITUTES, entity);
}

// --- LOGIQUE PRINCIPALE DE L'APPLICATION ---
detectGenerateBtn.addEventListener('click', () => {
    if (detectionStep === 'detect') {
        if (inputTextarea.value.trim() === '') { alert("Veuillez d'abord entrer du texte."); return; }
        const entities = new Set();
        const regex = /(\b\d{1,2}\s+[a-zA-Zû]+\s+\d{4}\b)|(\b\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}\b)|(\b\d{1,2}[.\-/]\d{1,2}[.\-/]\d{4}\b)|(\b\d+\b)|(\b[A-Z][a-zà-ÿ]+(?:[-'\s][A-Z][a-zà-ÿ]+)*\b)/g;
        let match;
        while ((match = regex.exec(inputTextarea.value)) !== null) {
            const commonExclusions = /^(Le|La|Les|Un|Une|Des|Et|Ou|Si|Quand|Comme|Dans|Sur)$/i;
            if (!commonExclusions.test(match[0])) { entities.add(match[0]); }
        }
        subjectsTextarea.value = Array.from(entities).join('\n');
        anonymesTextarea.value = '';
        resetAnonymizationState();
        updateDetectionButton('generate');
    } else {
        if (subjectsTextarea.value.trim() === '') { alert("Aucun sujet à traiter. Veuillez d'abord détecter des sujets."); return; }
        const subjects = subjectsTextarea.value.split('\n').filter(s => s.trim() !== '');
        const anonymes = subjects.map(s => generateSubstitute(s.trim()));
        anonymesTextarea.value = anonymes.join('\n');
        resetAnonymizationState();
        updateDetectionButton('detect');
    }
});

function getAnonymizationKey(inverse = false) {
    const subjects = subjectsTextarea.value.split('\n').map(s => s.trim());
    const anonymes = anonymesTextarea.value.split('\n').map(a => a.trim());
    const key = {};
    subjects.forEach((subject, index) => {
        if (subject && anonymes[index]) {
            if (inverse) { key[anonymes[index]] = subject; } 
            else { key[subject] = anonymes[index]; }
        }
    });
    return key;
}

function performReplacement(text, key) {
     let resultText = text;
     const sortedEntities = Object.keys(key).sort((a, b) => b.length - a.length);
     sortedEntities.forEach(original => {
         const replacement = key[original];
         const regex = new RegExp(`\\b${original.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'g');
         resultText = resultText.replace(regex, replacement);
     });
     return resultText;
}

anonymizeToggleButton.addEventListener('click', () => {
    if (isAnonymized) {
        const inverseKey = getAnonymizationKey(true);
        outputTextarea.value = performReplacement(outputTextarea.value, inverseKey);
        updateAnonymizationState(false);
    } else {
        const key = getAnonymizationKey();
        if (Object.keys(key).length === 0) { alert("La clé d'anonymisation est vide."); return; }
        outputTextarea.value = performReplacement(inputTextarea.value, key);
        updateAnonymizationState(true);
    }
});

function updateAnonymizationState(anonymized) {
    isAnonymized = anonymized;
    anonymizeToggleButton.innerHTML = isAnonymized ? "Dés-anonymiser" : "Anonymiser";
    anonymizeToggleButton.style.backgroundColor = isAnonymized ? "#ef4444" : "#2563eb";
}

function resetAnonymizationState() {
     updateAnonymizationState(false);
     outputTextarea.value = '';
}