document.addEventListener('DOMContentLoaded', () => {
    /* -----------------------------------------------------------
       1. View Elements
       ----------------------------------------------------------- */
    const homeSection = document.getElementById('home-section');
    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');

    /* -----------------------------------------------------------
       2. Controller Elements
       ----------------------------------------------------------- */
    // Navigation
    const goLoginBtn = document.getElementById('go-login-btn');
    const backHomeBtn = document.getElementById('back-home-btn');
    const logoutBtn = document.getElementById('logout-btn');

    // Login Form
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    // Admin Dashboard
    const bookForm = document.getElementById('book-form');
    const adminBookList = document.getElementById('admin-book-list');
    const adminSearchInput = document.getElementById('admin-search-input');

    // Public Home
    const publicBookList = document.getElementById('public-book-list');
    const publicSearchInput = document.getElementById('public-search-input');

    /* -----------------------------------------------------------
       3. Data State
       ----------------------------------------------------------- */
    /* -----------------------------------------------------------
       3. Data State
       ----------------------------------------------------------- */
    // Load from LocalStorage or Default
    let defaultBooks = [
        { id: 1, title: '시맨틱 웹 입문', author: '김철수', publisher: '홍길동출판사', year: '2023', category: '전공', status: '대출가능' },
        { id: 2, title: '현대 인공지능의 이해', author: '이영희', publisher: '미래IT', year: '2024', category: '교양', status: '대출중' },
        { id: 3, title: '자바스크립트 딥다이브', author: '이웅모', publisher: '위키북스', year: '2020', category: '전공', status: '대출가능' },
        { id: 4, title: '해리포터와 마법사의 돌', author: 'J.K. 롤링', publisher: '문학수첩', year: '1999', category: '기타', status: '대출가능' }
    ];
    
    let books = JSON.parse(localStorage.getItem('library-books')) || defaultBooks;

    // Helper to persist
    function saveBooks() {
        localStorage.setItem('library-books', JSON.stringify(books));
    }

    // Determine next ID based on max existing ID
    let nextId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;

    /* -----------------------------------------------------------
       4. Navigation Logic
       ----------------------------------------------------------- */
    function switchView(viewName) {
        // Hide all
        homeSection.classList.add('d-none');
        loginSection.classList.add('d-none');
        dashboardSection.classList.add('d-none');

        // Show target
        if (viewName === 'home') {
            homeSection.classList.remove('d-none');
            // RESET search input to avoid "Text present but no results" confusion
            publicSearchInput.value = ''; 
            renderPublicBooks(); 
        } else if (viewName === 'login') {
            loginSection.classList.remove('d-none');
            loginForm.reset();
            loginError.classList.add('d-none');
        } else if (viewName === 'dashboard') {
            dashboardSection.classList.remove('d-none');
            renderAdminBooks(); // Refresh admin list
            renderSources();    // Refresh Source Views
        }
    }

    goLoginBtn.addEventListener('click', () => switchView('login'));
    backHomeBtn.addEventListener('click', () => switchView('home'));
    logoutBtn.addEventListener('click', () => switchView('home')); // Logout -> Home

    /* -----------------------------------------------------------
       5. Login Logic
       ----------------------------------------------------------- */
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = usernameInput.value;
        const pw = passwordInput.value;

        if (id === 'abc' && pw === '1234') {
            switchView('dashboard');
        } else {
            loginError.classList.remove('d-none');
        }
    });

    /* -----------------------------------------------------------
       6. Book Management Logic (Shared Data)
       ----------------------------------------------------------- */
    
    // --- Add Book (Admin Only) ---
    bookForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('book-title').value;
        const author = document.getElementById('book-author').value;
        const publisher = document.getElementById('book-publisher').value;
        const year = document.getElementById('book-year').value;
        const category = document.getElementById('book-category').value;

        const newBook = {
            id: nextId++,
            title,
            author,
            publisher,
            year,
            category,
            status: '대출가능' // Default status
        };

        books.push(newBook);
        saveBooks(); // Save to LocalStorage
        
        renderAdminBooks(adminSearchInput.value); // Re-render admin view
        renderSources(); // Re-generate XML/RDF
        
        bookForm.reset();
        alert('데이터(XML/RDF)가 생성하여 저장되었습니다.');
    });

    // --- Render Admin List (Editable) ---
    function renderAdminBooks(filterText = '') {
        adminBookList.innerHTML = '';
        
        const filteredBooks = filterBooks(filterText);

        if (filteredBooks.length === 0) {
            adminBookList.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">검색 결과가 없습니다.</td></tr>';
            return;
        }

        filteredBooks.forEach(book => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${book.id}</td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td>${book.publisher || '-'}</td>
                <td>${book.year || '-'}</td>
                <td><button class="btn btn-sm btn-outline-danger delete-btn" data-id="${book.id}">삭제</button></td>
            `;
            adminBookList.appendChild(tr);
        });

        // Attach Delete Events
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                if(confirm('정말 삭제하시겠습니까?')) {
                    books = books.filter(b => b.id !== id);
                    saveBooks(); // Save to LocalStorage
                    renderAdminBooks(adminSearchInput.value);
                    renderSources(); // Refresh Sources
                }
            });
        });
    }

    // --- Render Source Views (XML / RDF) ---
    function renderSources() {
        const xmlOutput = document.getElementById('xml-output');
        const rdfOutput = document.getElementById('rdf-output');

        // 1. Generate XML
        let xmlString = '<?xml version="1.0" encoding="UTF-8"?>\n<Library>\n';
        books.forEach(book => {
            xmlString += `  <Book id="${book.id}">\n`;
            xmlString += `    <Title>${book.title}</Title>\n`;
            xmlString += `    <Author>${book.author}</Author>\n`;
            xmlString += `    <Publisher>${book.publisher || 'Unknown'}</Publisher>\n`;
            xmlString += `    <Year>${book.year || 'Unknown'}</Year>\n`;
            xmlString += `    <Category>${book.category}</Category>\n`;
            xmlString += `  </Book>\n`;
        });
        xmlString += '</Library>';
        xmlOutput.value = xmlString;

        // 2. Generate RDF (Turtle)
        let rdfString = '@prefix ex: <http://example.org/library/> .\n@prefix dc: <http://purl.org/dc/elements/1.1/> .\n@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .\n\n';
        books.forEach(book => {
            rdfString += `ex:book${book.id} rdf:type ex:Book ;\n`;
            rdfString += `    dc:title "${book.title}" ;\n`;
            rdfString += `    dc:creator "${book.author}" ;\n`;
            rdfString += `    dc:publisher "${book.publisher || 'Unknown'}" ;\n`;
            rdfString += `    dc:date "${book.year || 'Unknown'}" ;\n`;
            rdfString += `    ex:category "${book.category}" .\n\n`;
        });
        rdfOutput.value = rdfString;
    }

    // --- Render Public List (Read-only) ---
    function renderPublicBooks(filterText = '') {
        publicBookList.innerHTML = '';
        
        // [New Logic] If search input is empty, do not show full list.
        if (!filterText || filterText.trim() === '') {
            publicBookList.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-5">🔎 도서명 또는 저자를 입력하여 검색해주세요.</td></tr>';
            return;
        }

        const filteredBooks = filterBooks(filterText);

        if (filteredBooks.length === 0) {
            publicBookList.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-3">검색 결과가 없습니다.</td></tr>';
            return;
        }

        filteredBooks.forEach(book => {
            const tr = document.createElement('tr');
            // Status Badge Logic for Public View
            const statusBadge = book.status === '대출가능' 
                ? '<span class="badge bg-success">대출가능</span>' 
                : '<span class="badge bg-secondary">대출중</span>';

            tr.innerHTML = `
                <td class="fw-bold text-start ps-4">${book.title}</td>
                <td>${book.author}</td>
                <td><span class="badge rounded-pill ${getBadgeClass(book.category)}">${book.category}</span></td>
                <td>${statusBadge}</td>
            `;
            publicBookList.appendChild(tr);
        });
    }

    // --- Shared Helper ---
    function filterBooks(text) {
        return books.filter(book => 
            book.title.toLowerCase().includes(text.toLowerCase()) || 
            book.author.toLowerCase().includes(text.toLowerCase())
        );
    }

    function getBadgeClass(category) {
        switch(category) {
            case '전공': return 'bg-primary';
            case '교양': return 'bg-success';
            case '논문': return 'bg-info text-dark';
            default: return 'bg-secondary';
        }
    }

    // --- Search Event Listeners ---
    // --- Search Event Listeners ---
    adminSearchInput.addEventListener('input', (e) => renderAdminBooks(e.target.value));
    
    // Public Search: Input + Start Button + Enter Key
    publicSearchInput.addEventListener('input', (e) => renderPublicBooks(e.target.value));
    publicSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            renderPublicBooks(publicSearchInput.value);
            e.preventDefault(); 
        }
    });

    const publicSearchBtn = publicSearchInput.nextElementSibling;
    if (publicSearchBtn) {
        publicSearchBtn.addEventListener('click', () => {
            renderPublicBooks(publicSearchInput.value);
        });
    }

    /* -----------------------------------------------------------
       8. Advanced Semantic Features (XPath, SPARQL, Graph, Code)
       ----------------------------------------------------------- */
    
    // --- XPath Implementation ---
    document.getElementById('run-xpath-btn').addEventListener('click', () => {
        const query = document.getElementById('xpath-input').value;
        const xmlString = document.getElementById('xml-output').value;
        const resultList = document.getElementById('xpath-result-list');
        
        if (!xmlString) {
            alert('XML 데이터가 없습니다. 먼저 데이터를 생성해주세요.');
            return;
        }

        try {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlString, "text/xml");
            const iterator = xmlDoc.evaluate(query, xmlDoc, null, XPathResult.ANY_TYPE, null);
            
            resultList.innerHTML = '';
            
            let node = iterator.iterateNext();
            let count = 0;
            
            while (node) {
                count++;
                const li = document.createElement('li');
                li.className = 'list-group-item';
                // If text node or attribute, show value. If element, show text content or tag name.
                li.textContent = node.nodeType === 3 ? node.nodeValue : (node.textContent || node.nodeName);
                resultList.appendChild(li);
                node = iterator.iterateNext();
            }

            if (count === 0) {
                resultList.innerHTML = '<li class="list-group-item text-muted">검색 결과가 없습니다.</li>';
            }
        } catch (e) {
            resultList.innerHTML = `<li class="list-group-item text-danger">XPath 오류: ${e.message}</li>`;
        }
    });

    // --- SPARQL Implementation (Simulated) ---
    document.getElementById('run-sparql-btn').addEventListener('click', () => {
        const query = document.getElementById('sparql-input').value;
        const resultArea = document.getElementById('sparql-result-area');
        
        // Very basic line-based parser
        // Look for WHERE { ... }
        // Simple logic: Find "dc:date '2024'" or "dc:creator 'Kim'"
        
        let filtered = books;
        
        try {
            // Extract condition
            const whereMatch = query.match(/WHERE\s*\{(.*?)\}/s);
            if (whereMatch) {
                const condition = whereMatch[1].trim();
                
                // Check for dc:date (Year)
                const dateMatch = condition.match(/dc:date\s+"(\d+)"/);
                if (dateMatch) {
                    filtered = filtered.filter(b => b.year === dateMatch[1]);
                }
                
                // Check for dc:creator
                const creatorMatch = condition.match(/dc:creator\s+"(.*?)"/);
                if (creatorMatch) {
                    filtered = filtered.filter(b => b.author.includes(creatorMatch[1]));
                }

                // Check for dc:publisher
                const pubMatch = condition.match(/dc:publisher\s+"(.*?)"/);
                if (pubMatch) {
                    filtered = filtered.filter(b => b.publisher && b.publisher.includes(pubMatch[1]));
                }
            }

            // Render Table Results
            if (filtered.length === 0) {
                resultArea.innerHTML = '<p class="text-muted">검색 결과가 없습니다.</p>';
            } else {
                let html = '<table class="table table-sm table-bordered"><thead><tr><th>Subject</th><th>Title</th><th>Author</th><th>Year</th></tr></thead><tbody>';
                filtered.forEach(b => {
                    html += `<tr>
                        <td>ex:book${b.id}</td>
                        <td>${b.title}</td>
                        <td>${b.author}</td>
                        <td>${b.year}</td>
                    </tr>`;
                });
                html += '</tbody></table>';
                resultArea.innerHTML = html;
            }

        } catch (e) {
            resultArea.innerHTML = `<p class="text-danger">SPARQL 파싱 오류: ${e.message}</p>`;
        }
    });

    // --- RDF Graph Visualization (SVG) ---
    document.getElementById('refresh-graph-btn').addEventListener('click', renderGraph);
    document.getElementById('graph-tab').addEventListener('shown.bs.tab', renderGraph);
    
    // Global or delegate listener for graph clicks
    document.getElementById('graph-container').addEventListener('click', (e) => {
        // Traverse up to find 'author-group'
        const group = e.target.closest('.author-group');
        if (group) {
            const authorName = group.dataset.author;
            if (authorName) {
                // LOD Action: Navigate to data about this resource
                if(confirm(`'${authorName}' 저자의 관련 자료를 조회하시겠습니까? (LOD 탐색)`)) {
                    // Switch to List Tab
                    document.getElementById('list-tab').click();
                    // Execute Search
                    const adminSearchInput = document.getElementById('admin-search-input');
                    adminSearchInput.value = authorName;
                    renderAdminBooks(authorName);
                    // Provide feedback
                    // Optionally scroll to list
                    document.getElementById('admin-book-list').scrollIntoView({ behavior: 'smooth' });
                }
            }
        }
    });

    function renderGraph() {
        const container = document.getElementById('graph-container');
        if (books.length === 0) {
            container.innerHTML = '<div class="d-flex justify-content-center align-items-center h-100 text-muted">시각화할 데이터가 없습니다.</div>';
            return;
        }

        const width = container.clientWidth || 800;
        const height = container.clientHeight || 400;
        const cx = width / 2;
        const cy = height / 2;

        let svgContent = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Definitions
        svgContent += `
        <defs>
            <marker id="arrow" markerWidth="10" markerHeight="10" refX="20" refY="3" orient="auto">
                <path d="M0,0 L0,6 L9,3 z" fill="#999" />
            </marker>
        </defs>`;

        // 1. Cluster Data by Author
        const authorMap = {};
        books.forEach(book => {
            if (!authorMap[book.author]) {
                authorMap[book.author] = [];
            }
            authorMap[book.author].push(book);
        });
        const authors = Object.keys(authorMap);

        // 2. Draw Center (Library)
        svgContent += `<circle cx="${cx}" cy="${cy}" r="25" fill="#ffc107" stroke="#333" stroke-width="2"/>`;
        svgContent += `<text x="${cx}" y="${cy+5}" font-size="11" text-anchor="middle" font-weight="bold">Library</text>`;

        // 3. Layout Authors in a circle
        const authorRadius = 150;
        
        authors.forEach((author, i) => {
            const angle = (i / authors.length) * 2 * Math.PI;
            const ax = cx + authorRadius * Math.cos(angle);
            const ay = cy + authorRadius * Math.sin(angle);

            // Draw Link: Library -> Author
            svgContent += `<line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke="#ccc" stroke-width="1" />`;

            // 4. Layout Books around Author
            const booksList = authorMap[author];
            const bookOrbitRadius = 60;
            // Fan out books in a semi-circle relative to the author's angle
            const angleStep = Math.PI / (booksList.length + 1); // Spread over 180 degrees? Or full circle? 
            // Let's just do full circle around author for simplicity, or localized fan.
            
            booksList.forEach((book, j) => {
                // Offset calculation (making sure they don't overlap too much)
                const bAngle = angle + (j - (booksList.length-1)/2) * 0.5; // Spread around the author vector
                const bx = ax + bookOrbitRadius * Math.cos(bAngle);
                const by = ay + bookOrbitRadius * Math.sin(bAngle);

                // Link: Author -> Book
                svgContent += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#eee" stroke-width="1" marker-end="url(#arrow)" />`;
                
                // Book Node
                svgContent += `<circle cx="${bx}" cy="${by}" r="15" fill="#0d6efd" fill-opacity="0.1" stroke="#0d6efd"/>`;
                svgContent += `<text x="${bx}" y="${by+4}" font-size="8" text-anchor="middle" fill="#0d6efd">${book.title.substring(0,4)}..</text>`;
            });

            // Author Node (Interactive Group)
            svgContent += `
            <g class="author-group" data-author="${author}" style="cursor: pointer;">
                <title>클릭하여 '${author}'의 저작물 보기 (LOD)</title>
                <circle cx="${ax}" cy="${ay}" r="22" fill="#fff" stroke="#dc3545" stroke-width="2" />
                <text x="${ax}" y="${ay+4}" font-size="10" text-anchor="middle" fill="#333" font-weight="bold">${author}</text>
            </g>`;
        });

        svgContent += `</svg>`;
        container.innerHTML = svgContent;
    }

    /* -----------------------------------------------------------
       10. File Management (Import / Export)
       ----------------------------------------------------------- */
    
    // --- Export XML (Download) ---
    const downloadBtn = document.getElementById('xml-download-btn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            // Ensure data is fresh
            renderSources();
            const xmlContent = document.getElementById('xml-output').value;
            if (!xmlContent) {
                alert('저장할 데이터가 없습니다.');
                return;
            }

            const blob = new Blob([xmlContent], { type: 'application/xml' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'library_data.xml';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }

    // --- Import XML (Upload) ---
    const importBtn = document.getElementById('xml-import-btn');
    const fileInput = document.getElementById('xml-file-input');

    if (importBtn && fileInput) {
        importBtn.addEventListener('click', () => {
            const file = fileInput.files[0];
            if (!file) {
                alert('불러올 XML 파일을 선택해주세요.');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const xmlText = e.target.result;
                try {
                    const parser = new DOMParser();
                    const xmlDoc = parser.parseFromString(xmlText, "text/xml");
                    
                    // Allow "Library" or root element
                    const bookNodes = xmlDoc.getElementsByTagName('Book');
                    if (bookNodes.length === 0) {
                        throw new Error('올바른 형식의 XML 파일이 아닙니다. <Book> 태그가 없습니다.');
                    }

                    const newBooks = [];
                    for (let i = 0; i < bookNodes.length; i++) {
                        const node = bookNodes[i];
                        const getText = (tag) => {
                            const el = node.getElementsByTagName(tag)[0];
                            return el ? el.textContent : '';
                        };

                        newBooks.push({
                            id: parseInt(node.getAttribute('id')) || (i + 1),
                            title: getText('Title'),
                            author: getText('Author'),
                            publisher: getText('Publisher'),
                            year: getText('Year'),
                            category: getText('Category') || '기타',
                            status: '대출가능' // Default reset
                        });
                    }

                    // Update State
                    books = newBooks;
                    nextId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
                    
                    saveBooks();
                    renderAdminBooks();
                    renderSources();
                    renderPublicBooks(); // Update public view too
                    
                    alert(`성공적으로 ${newBooks.length}권의 도서 데이터를 불러왔습니다.`);
                } catch (err) {
                    alert('XML 파싱 중 오류가 발생했습니다: ' + err.message);
                }
            };
            reader.readAsText(file);
        });
    }

    /* -----------------------------------------------------------
       7. Initialization
       ----------------------------------------------------------- */
    // Start at Home
    switchView('home');
    
    // Load code
    loadSourceCode();
});
