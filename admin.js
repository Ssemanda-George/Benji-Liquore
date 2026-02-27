// ADMIN AUTHENTICATION (credentials are persisted in localStorage)
const DEFAULT_ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin123'
};

function getStoredCredentials() {
    const stored = JSON.parse(localStorage.getItem('adminCredentials'));
    if (stored && stored.username && stored.password) {
        return stored;
    }
    return DEFAULT_ADMIN_CREDENTIALS;
}

function setStoredCredentials(creds) {
    localStorage.setItem('adminCredentials', JSON.stringify(creds));
}

// ensure there is always at least a default set
(function initializeCredentials() {
    if (!localStorage.getItem('adminCredentials')) {
        setStoredCredentials(DEFAULT_ADMIN_CREDENTIALS);
    }
})();

function adminLogin() {
    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value.trim();
    const errorElement = document.getElementById('loginError');

    // Clear previous errors
    errorElement.textContent = '';

    if (!username || !password) {
        errorElement.textContent = '❌ Please enter both username and password';
        return;
    }

    const creds = getStoredCredentials();
    if (username === creds.username && password === creds.password) {
        // Store auth token in localStorage
        localStorage.setItem('adminAuth', 'true');
        localStorage.setItem('adminLoginTime', new Date().getTime());
        
        // Hide login modal and show admin content
        document.getElementById('adminLoginModal').style.display = 'none';
        document.getElementById('adminContent').style.display = 'block';
        
        // Clear inputs
        document.getElementById('adminUsername').value = '';
        document.getElementById('adminPassword').value = '';
        
        // Load initial data
        loadAdminProducts();
        // populate credentials form with current username
        populateCredentialsForm();
    } else {
        // Do not reveal any hints about the correct credentials
        errorElement.textContent = '❌ Invalid username or password';
        document.getElementById('adminPassword').value = '';
    }
}

function adminLogout(e) {
    if (e) e.preventDefault();
    
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('adminAuth');
        localStorage.removeItem('adminLoginTime');
        editingIndex = null;
        const addBtn = document.getElementById('addBtn');
        if (addBtn) addBtn.textContent = '✅ Add Product';
        
        // Hide admin content and show login modal
        document.getElementById('adminContent').style.display = 'none';
        document.getElementById('adminLoginModal').style.display = 'flex';
        
        // Clear all inputs
        document.getElementById('adminUsername').value = '';
        document.getElementById('adminPassword').value = '';
        document.getElementById('loginError').textContent = '';
        
        // Focus on username field
        document.getElementById('adminUsername').focus();
    }
}

function handleLoginKeypress(event) {
    if (event.key === 'Enter') {
        adminLogin();
    }
}

function checkAdminAuth() {
    editingIndex = null;
    const addBtn = document.getElementById('addBtn');
    if (addBtn) addBtn.textContent = '✅ Add Product';
    
    const authToken = localStorage.getItem('adminAuth');
    
    if (authToken === 'true') {
        // Check if session is still valid (24 hour expiry)
        const loginTime = localStorage.getItem('adminLoginTime');
        const oneDayInMs = 24 * 60 * 60 * 1000;
        
        if (loginTime && (new Date().getTime() - loginTime) > oneDayInMs) {
            // Session expired
            adminLogout();
        } else {
            // User is authenticated
            document.getElementById('adminLoginModal').style.display = 'none';
            document.getElementById('adminContent').style.display = 'block';
            loadAdminProducts();
            populateCredentialsForm();
        }
    } else {
        // User not authenticated
        document.getElementById('adminLoginModal').style.display = 'flex';
        document.getElementById('adminContent').style.display = 'none';
        document.getElementById('adminUsername').focus();
    }
}

let editingIndex = null;

function loadAdminProducts() {
    const products = JSON.parse(localStorage.getItem("products")) || [];
    const container = document.getElementById("admin-products");
    container.innerHTML = "";

    if (products.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #999; padding: 40px;">No products yet. Add one to get started!</p>';
        return;
    }

    products.forEach((product, index) => {
        container.innerHTML += `
            <div class="admin-product-item">
                <img src="${product.image || 'https://via.placeholder.com/200x150?text=Product'}" alt="${product.name}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 5px; margin-bottom: 10px;" onerror="this.src='https://via.placeholder.com/200x150?text=Product'">
                <h4 style="margin: 10px 0 5px; color: #333; font-size: 14px;">${product.name}</h4>
                <p style="margin: 5px 0; color: #d4793a; font-weight: bold;">UGX ${Number(product.price).toLocaleString()}</p>
                <p style="margin: 5px 0; color: #666; font-size: 12px;">${product.category}</p>
                <div style="display:flex; gap:6px;">
                    <button onclick="editProduct(${index})" style="background: #007bff;">Edit</button>
                    <button onclick="deleteProduct(${index})" style="background: #dc3545;">Delete</button>
                </div>
            </div>
        `;
    });
}

function addProduct() {
    const name = document.getElementById("name").value.trim();
    const price = document.getElementById("price").value.trim();
    const category = document.getElementById("category").value.trim();
    const imageFile = document.getElementById("image").files[0];

    if (!name || !price || !category) {
        alert("Please fill in Product Name, Price, and Category");
        return;
    }

    if (isNaN(price) || price <= 0) {
        alert("Please enter a valid price");
        return;
    }

    // if editing, we may not need a new image
    const products = JSON.parse(localStorage.getItem("products")) || [];

    if (editingIndex !== null) {
        // update existing
        const product = products[editingIndex];
        product.name = name;
        product.price = parseInt(price);
        product.category = category;
        // if new image provided, read and update, else keep old
        if (imageFile) {
            if (imageFile.size > 2 * 1024 * 1024) {
                alert("Image size must be less than 2MB");
                return;
            }
            const reader = new FileReader();
            reader.onload = function(e) {
                product.image = e.target.result;
                finalizeSave(products, name, true);
            };
            reader.onerror = function() {
                alert("Error reading file. Please try again.");
            };
            reader.readAsDataURL(imageFile);
            return; // wait for file reader
        } else {
            finalizeSave(products, name, true);
            return;
        }
    }

    // Check file size (max 2MB)
    if (!imageFile) {
        alert("Please upload a product image");
        return;
    }

    if (imageFile.size > 2 * 1024 * 1024) {
        alert("Image size must be less than 2MB");
        return;
    }

    // Read file and convert to base64
    const reader = new FileReader();
    reader.onload = function(e) {
        products.push({
            name,
            price: parseInt(price),
            category,
            image: e.target.result // Base64 encoded image
        });

        finalizeSave(products, name, false);
    };
    
    reader.onerror = function() {
        alert("Error reading file. Please try again.");
    };
    
    reader.readAsDataURL(imageFile);
}

function finalizeSave(products, name, wasEdit) {
    localStorage.setItem("products", JSON.stringify(products));
    document.getElementById("name").value = "";
    document.getElementById("price").value = "";
    document.getElementById("category").value = "";
    document.getElementById("image").value = "";
    editingIndex = null;
    document.getElementById('addBtn').textContent = '✅ Add Product';
    alert(wasEdit ? `✅ ${name} updated successfully!` : `✅ ${name} added successfully!`);
    loadAdminProducts();
}

function editProduct(index) {
    const products = JSON.parse(localStorage.getItem("products")) || [];
    const product = products[index];
    if (!product) return;
    editingIndex = index;
    document.getElementById("name").value = product.name;
    document.getElementById("price").value = product.price;
    document.getElementById("category").value = product.category;
    // image not filled (user must upload new to change)
    document.getElementById('addBtn').textContent = '✏️ Update Product';
    document.getElementById('name').focus();
}

function deleteProduct(index) {
    if (confirm("Are you sure you want to delete this product?")) {
        const products = JSON.parse(localStorage.getItem("products")) || [];
        const productName = products[index].name;
        products.splice(index, 1);
        localStorage.setItem("products", JSON.stringify(products));
        alert(`✅ ${productName} deleted!`);
        loadAdminProducts();
    }
}

function changeAdminCredentials() {
    const newUser = document.getElementById('newAdminUsername').value.trim();
    const newPass = document.getElementById('newAdminPassword').value;
    const confirmPass = document.getElementById('confirmAdminPassword').value;
    const msgEl = document.getElementById('credMessage');

    msgEl.textContent = '';

    if (!newUser || !newPass || !confirmPass) {
        msgEl.textContent = '❌ Please fill in all fields';
        return;
    }
    if (newPass !== confirmPass) {
        msgEl.textContent = '❌ Passwords do not match';
        return;
    }

    setStoredCredentials({ username: newUser, password: newPass });
    msgEl.textContent = '✅ Credentials updated. You will be logged out now.';

    // clear auth and force re-login after a short delay so user can read message
    setTimeout(() => {
        adminLogout();
    }, 1500);
}

function populateCredentialsForm() {
    const creds = getStoredCredentials();
    const userInput = document.getElementById('newAdminUsername');
    if (userInput) {
        userInput.value = creds.username;
    }
}

function toggleNav() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    navbar.classList.toggle('nav-open');
}

// Admin Settings Modal Functions
function openAdminSettings(event) {
    event.preventDefault();
    const modal = document.getElementById('adminSettingsModal');
    if (modal) {
        modal.style.display = 'flex';
        populateCredentialsForm();
    }
}

function closeAdminSettings() {
    const modal = document.getElementById('adminSettingsModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Close modal when clicking outside of it
window.addEventListener('click', function(event) {
    const settingsModal = document.getElementById('adminSettingsModal');
    if (event.target === settingsModal) {
        closeAdminSettings();
    }
});

window.onload = checkAdminAuth;