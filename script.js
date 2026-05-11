document.addEventListener('DOMContentLoaded', () => {
    const generateBtn = document.getElementById('generateBtn');
    const clearBtn = document.getElementById('clearBtn');
    const copyBtn = document.getElementById('copyBtn');
    const textInput = document.getElementById('textInput');
    const targetLanguage = document.getElementById('targetLanguage');
    const resultContainer = document.getElementById('resultContainer');
    const resultArea = document.getElementById('resultArea');
    const loadingState = document.getElementById('loadingState');
    const errorArea = document.getElementById('errorArea');
    const historyList = document.getElementById('historyList');
    
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeIcon');
    const menuBtn = document.getElementById('menuBtn');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');

    // Theme Logic
    if (localStorage.getItem('transTheme') === 'dark' || (!('transTheme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
    }
    themeToggle.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        if (document.documentElement.classList.contains('dark')) {
            localStorage.setItem('transTheme', 'dark');
            themeIcon.classList.replace('fa-moon', 'fa-sun');
        } else {
            localStorage.setItem('transTheme', 'light');
            themeIcon.classList.replace('fa-sun', 'fa-moon');
        }
    });

    // Sidebar Logic
    function openSidebar() {
        sidebar.classList.remove('-translate-x-full');
        overlay.classList.remove('hidden');
    }
    function closeSidebar() {
        sidebar.classList.add('-translate-x-full');
        overlay.classList.add('hidden');
    }
    menuBtn.addEventListener('click', openSidebar);
    closeSidebarBtn.addEventListener('click', closeSidebar);
    overlay.addEventListener('click', closeSidebar);

    loadHistory();

    clearBtn.addEventListener('click', () => {
        textInput.value = '';
        resultContainer.classList.add('hidden');
        errorArea.classList.add('hidden');
        textInput.focus();
    });

    copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(resultArea.textContent).then(() => {
            const originalIcon = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fa-solid fa-check text-green-500"></i> Copied!';
            setTimeout(() => { copyBtn.innerHTML = originalIcon; }, 2000);
        });
    });

    generateBtn.addEventListener('click', async () => {
        const sourceText = textInput.value.trim();
        const language = targetLanguage.value;

        if (!sourceText) {
            showError("Please enter some text to translate.");
            return;
        }

        errorArea.classList.add('hidden');
        resultContainer.classList.add('hidden');
        loadingState.classList.remove('hidden');
        generateBtn.disabled = true;
        generateBtn.classList.add('opacity-75', 'cursor-not-allowed');

        try {
            const response = await fetch('api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: sourceText, language: language })
            });
            const data = await response.json();
            
            if (!response.ok || data.error) throw new Error(data.error || 'Failed to connect to the translation service.');

            resultArea.textContent = data.message;
            resultContainer.classList.remove('hidden');
            
            saveToHistory(sourceText, data.message, language);
        } catch (error) {
            showError(error.message);
        } finally {
            loadingState.classList.add('hidden');
            generateBtn.disabled = false;
            generateBtn.classList.remove('opacity-75', 'cursor-not-allowed');
        }
    });

    function showError(message) {
        errorArea.textContent = message;
        errorArea.classList.remove('hidden');
    }

    function saveToHistory(source, translation, lang) {
        let history = JSON.parse(localStorage.getItem('transHistory')) || [];
        history.unshift({ id: Date.now(), source: source, translation: translation, lang: lang });
        if (history.length > 15) history.pop();
        localStorage.setItem('transHistory', JSON.stringify(history));
        loadHistory();
    }

    function loadHistory() {
        let history = JSON.parse(localStorage.getItem('transHistory')) || [];
        historyList.innerHTML = '';
        
        if (history.length === 0) {
            historyList.innerHTML = '<li class="text-slate-500 dark:text-slate-500 italic text-center text-sm">No translations yet!</li>';
            return;
        }
        
        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition duration-300 relative group flex justify-between items-start';
            
            const previewSource = item.source.length > 30 ? item.source.substring(0, 30) + '...' : item.source;
            
            li.innerHTML = `
                <div class="pr-8 w-full">
                    <span class="font-bold text-violet-600 dark:text-violet-400 text-xs uppercase mb-1 block bg-violet-100 dark:bg-violet-900/30 inline-block px-2 py-1 rounded">To: ${item.lang}</span>
                    <span class="text-slate-500 dark:text-slate-400 text-xs block mb-1">"${previewSource}"</span>
                    <span class="text-slate-800 dark:text-slate-200 font-medium text-sm block truncate" dir="auto">${item.translation}</span>
                </div>
            `;
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'absolute top-2 right-2 text-slate-400 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full hover:bg-red-50 dark:hover:bg-red-900/30';
            deleteBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
            
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                let currentHistory = JSON.parse(localStorage.getItem('transHistory')) || [];
                currentHistory = currentHistory.filter(h => h.id !== item.id);
                localStorage.setItem('transHistory', JSON.stringify(currentHistory));
                loadHistory();
            });

            li.addEventListener('click', () => {
                textInput.value = item.source;
                targetLanguage.value = item.lang;
                resultArea.textContent = item.translation;
                resultContainer.classList.remove('hidden');
                closeSidebar();
            });
            
            li.appendChild(deleteBtn);
            historyList.appendChild(li);
        });
    }
});