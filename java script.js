// Tax rate constant
        const TAX_RATE = 0.14;
        
        // Initialize data from localStorage with validation
        let invoices = [];
        try {
            const storedInvoices = localStorage.getItem('invoices');
            if (storedInvoices) {
                invoices = JSON.parse(storedInvoices);
                
                // Validate and clean up invoice data
                invoices = invoices.filter(invoice => {
                    // Check if invoice has required properties with valid values
                    return invoice && 
                           invoice.id && 
                           invoice.number && 
                           invoice.date &&
                           Array.isArray(invoice.items) &&
                           typeof invoice.subtotal === 'number' && !isNaN(invoice.subtotal) &&
                           typeof invoice.tax === 'number' && !isNaN(invoice.tax) &&
                           typeof invoice.total === 'number' && !isNaN(invoice.total);
                });
                
                // Save cleaned data back to localStorage
                localStorage.setItem('invoices', JSON.stringify(invoices));
            }
        } catch (error) {
            console.error('Error loading invoices from localStorage:', error);
            // Reset to empty array if there's an error
            invoices = [];
            localStorage.setItem('invoices', JSON.stringify(invoices));
        }
        
        // DOM Elements
        const invoiceTab = document.getElementById('invoice-tab');
        const dashboardTab = document.getElementById('dashboard-tab');
        const invoicesTab = document.getElementById('invoices-tab');
        const invoiceSection = document.getElementById('invoice-section');
        const dashboardSection = document.getElementById('dashboard-section');
        const invoicesSection = document.getElementById('invoices-section');
        const invoiceForm = document.getElementById('invoice-form');
        const itemsContainer = document.getElementById('items-container');
        const addItemBtn = document.getElementById('add-item');
        const saveInvoiceBtn = document.getElementById('save-invoice');
        const printModal = document.getElementById('print-modal');
        const closePrintBtn = document.getElementById('close-print');
        const printButton = document.getElementById('print-button');
        const downloadPdfBtn = document.getElementById('download-pdf');
        const printDashboardBtn = document.getElementById('print-dashboard');
        const clearAllBtn = document.getElementById('clear-all');
        const refreshInvoicesBtn = document.getElementById('refresh-invoices');
        const exportCsvBtn = document.getElementById('export-csv');
        const viewModal = document.getElementById('view-modal');
        const closeViewBtn = document.getElementById('close-view');
        const printFromViewBtn = document.getElementById('print-from-view');
        
        // Current invoice being viewed
        let currentViewInvoiceIndex = -1;
        
        // Tab switching
        function switchTab(tab) {
            // Hide all sections
            invoiceSection.classList.add('hidden');
            dashboardSection.classList.add('hidden');
            invoicesSection.classList.add('hidden');
            
            // Remove active class from all tabs
            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.classList.remove('tab-active');
            });
            
            // Show selected section and activate tab
            if (tab === 'invoice') {
                invoiceSection.classList.remove('hidden');
                invoiceTab.classList.add('tab-active');
            } else if (tab === 'dashboard') {
                dashboardSection.classList.remove('hidden');
                dashboardTab.classList.add('tab-active');
                updateDashboard();
            } else if (tab === 'invoices') {
                invoicesSection.classList.remove('hidden');
                invoicesTab.classList.add('tab-active');
                renderInvoicesList();
            }
        }
        
        // Add new item row
        function addItemRow() {
            const newRow = document.createElement('tr');
            newRow.className = 'item-row';
            newRow.innerHTML = `
                <td class="border p-3">
                    <input type="text" class="item-description w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="وصف الصنف">
                </td>
                <td class="border p-3">
                    <input type="number" class="item-amount w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="0.00" min="0" step="0.01">
                </td>
                <td class="border p-3">
                    <span class="tax-amount">0.00</span>
                </td>
                <td class="border p-3">
                    <span class="total-amount">0.00</span>
                </td>
                <td class="border p-3 text-center">
                    <button type="button" class="remove-item text-red-500 hover:text-red-700 action-btn">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            itemsContainer.appendChild(newRow);
            
            // Add event listeners to new inputs
            const newItemInputs = newRow.querySelectorAll('.item-amount');
            newItemInputs.forEach(input => {
                input.addEventListener('input', calculateTotals);
            });
            
            // Add event listener to remove button
            const removeBtn = newRow.querySelector('.remove-item');
            removeBtn.addEventListener('click', function() {
                if (itemsContainer.children.length > 1) {
                    newRow.remove();
                    calculateTotals();
                } else {
                    alert('يجب أن تحتوي الفاتورة على صنف واحد على الأقل');
                }
            });
        }
        
        // Calculate totals for all items
        function calculateTotals() {
            let subtotal = 0;
            let totalTax = 0;
            let grandTotal = 0;
            
            document.querySelectorAll('.item-row').forEach(row => {
                const amountInput = row.querySelector('.item-amount');
                const taxSpan = row.querySelector('.tax-amount');
                const totalSpan = row.querySelector('.total-amount');
                
                const amount = parseFloat(amountInput.value) || 0;
                const tax = amount * TAX_RATE;
                const total = amount + tax;
                
                taxSpan.textContent = tax.toFixed(2);
                totalSpan.textContent = total.toFixed(2);
                
                subtotal += amount;
                totalTax += tax;
                grandTotal += total;
            });
            
            // Update summary
            document.getElementById('subtotal').textContent = subtotal.toFixed(2);
            document.getElementById('total-tax').textContent = totalTax.toFixed(2);
            document.getElementById('grand-total').textContent = grandTotal.toFixed(2);
            
            // Update preview
            document.getElementById('preview-subtotal').textContent = subtotal.toFixed(2);
            document.getElementById('preview-tax').textContent = totalTax.toFixed(2);
            document.getElementById('preview-total').textContent = grandTotal.toFixed(2);
        }
        
        // Update invoice preview
        function updatePreview() {
            // Update invoice number and date
            document.getElementById('preview-invoice-number').textContent = 
                document.getElementById('invoice-number').value || '-';
            document.getElementById('preview-date').textContent = 
                document.getElementById('invoice-date').value || '-';
            
            // Update items preview
            const previewItems = document.getElementById('preview-items');
            previewItems.innerHTML = '';
            
            let hasItems = false;
            
            document.querySelectorAll('.item-row').forEach((row, index) => {
                const description = row.querySelector('.item-description').value;
                const amount = row.querySelector('.item-amount').value || '0.00';
                const tax = row.querySelector('.tax-amount').textContent;
                const total = row.querySelector('.total-amount').textContent;
                
                if (description || parseFloat(amount) > 0) {
                    hasItems = true;
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td class="border p-2 text-center">${index + 1}</td>
                        <td class="border p-2">${description || '-'}</td>
                        <td class="border p-2 text-right">${parseFloat(amount).toFixed(2)}</td>
                        <td class="border p-2 text-right">${tax}</td>
                        <td class="border p-2 text-right">${total}</td>
                    `;
                    previewItems.appendChild(tr);
                }
            });
            
            if (!hasItems) {
                previewItems.innerHTML = '<tr><td colspan="5" class="border p-4 text-center text-gray-500">لا توجد أصناف</td></tr>';
            }
        }
        
        // Save invoice to localStorage
        function saveInvoice(invoiceData) {
            // Validate invoice data before saving
            if (!invoiceData || 
                !invoiceData.id || 
                !invoiceData.number || 
                !invoiceData.date ||
                !Array.isArray(invoiceData.items) ||
                typeof invoiceData.subtotal !== 'number' || isNaN(invoiceData.subtotal) ||
                typeof invoiceData.tax !== 'number' || isNaN(invoiceData.tax) ||
                typeof invoiceData.total !== 'number' || isNaN(invoiceData.total)) {
                console.error('Invalid invoice data:', invoiceData);
                showNotification('خطأ في بيانات الفاتورة', 'error');
                return false;
            }
            
            invoices.push(invoiceData);
            localStorage.setItem('invoices', JSON.stringify(invoices));
            return true;
        }
        
        // Render invoices list
        function renderInvoicesList() {
            const invoicesList = document.getElementById('invoices-list');
            
            if (invoices.length === 0) {
                invoicesList.innerHTML = '<tr><td colspan="6" class="border p-8 text-center text-gray-500">لا توجد فواتير محفوظة</td></tr>';
                return;
            }
            
            invoicesList.innerHTML = '';
            
            invoices.slice().reverse().forEach((invoice, index) => {
                const originalIndex = invoices.length - 1 - index;
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50';
                row.innerHTML = `
                    <td class="border p-3">${invoice.number}</td>
                    <td class="border p-3">${invoice.date}</td>
                    <td class="border p-3 text-right">${invoice.subtotal.toFixed(2)}</td>
                    <td class="border p-3 text-right">${invoice.tax.toFixed(2)}</td>
                    <td class="border p-3 text-right">${invoice.total.toFixed(2)}</td>
                    <td class="border p-3 text-center">
                        <button class="view-invoice text-blue-600 hover:text-blue-800 mx-2 action-btn" data-index="${originalIndex}" title="عرض الفاتورة">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="print-invoice text-green-600 hover:text-green-800 mx-2 action-btn" data-index="${originalIndex}" title="طباعة الفاتورة">
                            <i class="fas fa-print"></i>
                        </button>
                        <button class="delete-invoice text-red-600 hover:text-red-800 mx-2 action-btn" data-index="${originalIndex}" title="حذف الفاتورة">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
                invoicesList.appendChild(row);
            });
            
            // Add event listeners to action buttons
            document.querySelectorAll('.view-invoice').forEach(btn => {
                btn.addEventListener('click', function() {
                    const index = parseInt(this.getAttribute('data-index'));
                    viewInvoice(index);
                });
            });
            
            document.querySelectorAll('.print-invoice').forEach(btn => {
                btn.addEventListener('click', function() {
                    const index = parseInt(this.getAttribute('data-index'));
                    printInvoice(index);
                });
            });
            
            document.querySelectorAll('.delete-invoice').forEach(btn => {
                btn.addEventListener('click', function() {
                    const index = parseInt(this.getAttribute('data-index'));
                    deleteInvoice(index);
                });
            });
        }
        
        // View invoice details
        function viewInvoice(index) {
            const invoice = invoices[index];
            currentViewInvoiceIndex = index;
            
            // Populate view modal with invoice data
            document.getElementById('view-invoice-number').textContent = invoice.number;
            document.getElementById('view-date').textContent = invoice.date;
            document.getElementById('view-subtotal').textContent = invoice.subtotal.toFixed(2);
            document.getElementById('view-tax').textContent = invoice.tax.toFixed(2);
            document.getElementById('view-total').textContent = invoice.total.toFixed(2);
            
            // Populate items
            const viewItems = document.getElementById('view-items');
            viewItems.innerHTML = '';
            
            invoice.items.forEach((item, idx) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="border p-2 text-center">${idx + 1}</td>
                    <td class="border p-2">${item.description}</td>
                    <td class="border p-2 text-right">${item.amount.toFixed(2)}</td>
                    <td class="border p-2 text-right">${item.tax.toFixed(2)}</td>
                    <td class="border p-2 text-right">${item.total.toFixed(2)}</td>
                `;
                viewItems.appendChild(tr);
            });
            
            // Show view modal
            viewModal.classList.remove('hidden');
        }
        
        // Print invoice
        function printInvoice(index) {
            const invoice = invoices[index];
            
            // Populate print modal with invoice data
            document.getElementById('print-invoice-number').textContent = invoice.number;
            document.getElementById('print-invoice-date').textContent = invoice.date;
            document.getElementById('print-subtotal').textContent = invoice.subtotal.toFixed(2);
            document.getElementById('print-tax').textContent = invoice.tax.toFixed(2);
            document.getElementById('print-total').textContent = invoice.total.toFixed(2);
            
            // Populate items
            const printItems = document.getElementById('print-items');
            printItems.innerHTML = '';
            
            invoice.items.forEach((item, idx) => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="border p-2 text-center">${idx + 1}</td>
                    <td class="border p-2">${item.description}</td>
                    <td class="border p-2 text-right">${item.amount.toFixed(2)}</td>
                    <td class="border p-2 text-right">${item.tax.toFixed(2)}</td>
                    <td class="border p-2 text-right">${item.total.toFixed(2)}</td>
                `;
                printItems.appendChild(tr);
            });
            
            // Show print modal
            printModal.classList.remove('hidden');
        }
        
        // Delete invoice
        function deleteInvoice(index) {
            if (confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) {
                invoices.splice(index, 1);
                localStorage.setItem('invoices', JSON.stringify(invoices));
                renderInvoicesList();
                updateDashboard();
                
                // Show success message
                showNotification('تم حذف الفاتورة بنجاح', 'success');
            }
        }
        
        // Clear all invoices
        function clearAllInvoices() {
            if (invoices.length === 0) {
                showNotification('لا توجد فواتير لحذفها', 'info');
                return;
            }
            
            if (confirm('هل أنت متأكد من حذف جميع الفواتير؟ لا يمكن التراجع عن هذا الإجراء.')) {
                invoices = [];
                localStorage.setItem('invoices', JSON.stringify(invoices));
                renderInvoicesList();
                updateDashboard();
                
                // Show success message
                showNotification('تم حذف جميع الفواتير بنجاح', 'success');
            }
        }
        
        // Update dashboard - FIXED VERSION
        function updateDashboard() {
            // Calculate totals with proper validation
            let totalInvoices = invoices.length;
            let totalSubtotal = 0;
            let totalTax = 0;
            let totalAmount = 0;
            
            invoices.forEach(invoice => {
                // Ensure values are numbers and not NaN
                const subtotal = typeof invoice.subtotal === 'number' && !isNaN(invoice.subtotal) ? invoice.subtotal : 0;
                const tax = typeof invoice.tax === 'number' && !isNaN(invoice.tax) ? invoice.tax : 0;
                const total = typeof invoice.total === 'number' && !isNaN(invoice.total) ? invoice.total : 0;
                
                totalSubtotal += subtotal;
                totalTax += tax;
                totalAmount += total;
            });
            
            // Update dashboard cards with formatted numbers
            document.getElementById('total-invoices').textContent = totalInvoices;
            document.getElementById('dashboard-subtotal').textContent = totalSubtotal.toFixed(2);
            document.getElementById('dashboard-tax').textContent = totalTax.toFixed(2);
            document.getElementById('dashboard-total').textContent = totalAmount.toFixed(2);
            
            // Update recent invoices
            const recentInvoices = document.getElementById('recent-invoices');
            recentInvoices.innerHTML = '';
            
            if (invoices.length === 0) {
                recentInvoices.innerHTML = '<p class="text-center text-gray-500 py-8">لا توجد فواتير سابقة</p>';
                return;
            }
            
            const recent = invoices.slice(-5).reverse();
            recent.forEach(invoice => {
                const total = typeof invoice.total === 'number' && !isNaN(invoice.total) ? invoice.total.toFixed(2) : '0.00';
                
                const div = document.createElement('div');
                div.className = 'flex justify-between items-center p-4 bg-white rounded-lg shadow';
                div.innerHTML = `
                    <div>
                        <p class="font-medium">${invoice.number}</p>
                        <p class="text-sm text-gray-600">${invoice.date}</p>
                    </div>
                    <div class="text-right">
                        <p class="font-medium">${total}</p>
                        <p class="text-sm text-gray-600">بعد الضريبة</p>
                    </div>
                `;
                recentInvoices.appendChild(div);
            });
        }
        
        // Print dashboard
        function printDashboard() {
            window.print();
        }
        
        // Create invoice data from form
        function createInvoiceData() {
            // Get form data
            const invoiceNumber = document.getElementById('invoice-number').value || `INV-${Date.now()}`;
            const invoiceDate = document.getElementById('invoice-date').value || new Date().toISOString().split('T')[0];
            
            // Get items
            const items = [];
            
            document.querySelectorAll('.item-row').forEach((row, index) => {
                const description = row.querySelector('.item-description').value.trim();
                const amount = parseFloat(row.querySelector('.item-amount').value) || 0;
                
                if (!description && amount === 0) return; // Skip empty rows
                
                const tax = amount * TAX_RATE;
                const total = amount + tax;
                
                items.push({
                    description,
                    amount,
                    tax,
                    total
                });
            });
            
            // Calculate totals
            const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
            const tax = items.reduce((sum, item) => sum + item.tax, 0);
            const total = subtotal + tax;
            
            // Create invoice object
            return {
                id: Date.now(),
                number: invoiceNumber,
                date: invoiceDate,
                items,
                subtotal,
                tax,
                total
            };
        }
        
        // Validate invoice form
        function validateInvoiceForm() {
            let isValid = true;
            let hasItems = false;
            
            document.querySelectorAll('.item-row').forEach((row, index) => {
                const description = row.querySelector('.item-description').value.trim();
                const amount = parseFloat(row.querySelector('.item-amount').value) || 0;
                
                if (!description && amount === 0) return; // Skip empty rows
                
                hasItems = true;
                
                if (!description) {
                    alert(`يرجى إدخال البيان للصنف رقم ${index + 1}`);
                    isValid = false;
                    return;
                }
                
                if (amount <= 0) {
                    alert(`يرجى إدخال مبلغ صحيح للصنف "${description}"`);
                    isValid = false;
                    return;
                }
            });
            
            if (!hasItems) {
                alert('يرجى إضافة صنف واحد على الأقل للفاتورة');
                isValid = false;
            }
            
            return isValid;
        }
        
        // Show notification
        function showNotification(message, type = 'info') {
            // Create notification element
            const notification = document.createElement('div');
            notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg text-white z-50 fade-in ${
                type === 'success' ? 'bg-green-500' : 
                type === 'error' ? 'bg-red-500' : 
                type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
            }`;
            notification.innerHTML = `
                <div class="flex items-center">
                    <i class="fas ${
                        type === 'success' ? 'fa-check-circle' : 
                        type === 'error' ? 'fa-exclamation-circle' : 
                        type === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle'
                    } ml-2"></i>
                    <span>${message}</span>
                </div>
            `;
            
            // Add to page
            document.body.appendChild(notification);
            
            // Remove after 3 seconds
            setTimeout(() => {
                notification.remove();
            }, 3000);
        }
        
        // Export to CSV
        function exportToCSV() {
            if (invoices.length === 0) {
                showNotification('لا توجد فواتير لتصديرها', 'info');
                return;
            }
            
            let csvContent = "رقم الفاتورة,التاريخ,المجموع قبل الضريبة,الضريبة,المجموع النهائي\n";
            
            invoices.forEach(invoice => {
                csvContent += `"${invoice.number}","${invoice.date}",${invoice.subtotal},${invoice.tax},${invoice.total}\n`;
            });
            
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "الفواتير.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            showNotification('تم تصدير البيانات بنجاح', 'success');
        }
        
        // Generate PDF
        function generatePDF() {
            // Get the print content
            const printContent = document.getElementById('print-invoice');
            
            // Use html2canvas and jsPDF to generate PDF
            html2canvas(printContent).then(canvas => {
                const imgData = canvas.toDataURL('image/png');
                const pdf = new jspdf.jsPDF('p', 'mm', 'a4');
                const imgWidth = 210; // A4 width in mm
                const pageHeight = 297; // A4 height in mm
                const imgHeight = canvas.height * imgWidth / canvas.width;
                let heightLeft = imgHeight;
                let position = 0;
                
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
                
                // Add new pages if content is taller than one page
                while (heightLeft >= 0) {
                    position = heightLeft - imgHeight;
                    pdf.addPage();
                    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                    heightLeft -= pageHeight;
                }
                
                pdf.save(`فاتورة-${document.getElementById('print-invoice-number').textContent}.pdf`);
                
                showNotification('تم تحميل PDF بنجاح', 'success');
            });
        }
        
        // Event Listeners
        invoiceTab.addEventListener('click', () => switchTab('invoice'));
        dashboardTab.addEventListener('click', () => switchTab('dashboard'));
        invoicesTab.addEventListener('click', () => switchTab('invoices'));
        
        addItemBtn.addEventListener('click', addItemRow);
        
        // Save invoice button
        saveInvoiceBtn.addEventListener('click', function() {
            // Validate form
            if (!validateInvoiceForm()) return;
            
            // Create invoice data
            const invoiceData = createInvoiceData();
            
            // Save invoice
            const saved = saveInvoice(invoiceData);
            
            if (saved) {
                // Show success message
                showNotification('تم تسجيل الفاتورة بنجاح!', 'success');
                
                // Reset form
                invoiceForm.reset();
                document.getElementById('invoice-date').valueAsDate = new Date();
                
                // Reset items container to one row
                itemsContainer.innerHTML = `
                    <tr class="item-row">
                        <td class="border p-3">
                            <input type="text" class="item-description w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="وصف الصنف">
                        </td>
                        <td class="border p-3">
                            <input type="number" class="item-amount w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="0.00" min="0" step="0.01">
                        </td>
                        <td class="border p-3">
                            <span class="tax-amount">0.00</span>
                        </td>
                        <td class="border p-3">
                            <span class="total-amount">0.00</span>
                        </td>
                        <td class="border p-3 text-center">
                            <button type="button" class="remove-item text-red-500 hover:text-red-700 action-btn">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
                
                // Re-add event listeners
                document.querySelectorAll('.item-amount').forEach(input => {
                    input.addEventListener('input', function() {
                        calculateTotals();
                        updatePreview();
                    });
                });
                
                document.querySelectorAll('.item-description').forEach(input => {
                    input.addEventListener('input', updatePreview);
                });
                
                document.querySelectorAll('.remove-item').forEach(btn => {
                    btn.addEventListener('click', function() {
                        if (itemsContainer.children.length > 1) {
                            this.closest('.item-row').remove();
                            calculateTotals();
                            updatePreview();
                        } else {
                            alert('يجب أن تحتوي الفاتورة على صنف واحد على الأقل');
                        }
                    });
                });
                
                // Reset totals
                document.getElementById('subtotal').textContent = '0.00';
                document.getElementById('total-tax').textContent = '0.00';
                document.getElementById('grand-total').textContent = '0.00';
                
                // Reset preview
                updatePreview();
                
                // Update dashboard and invoices list
                updateDashboard();
                renderInvoicesList();
            }
        });
        
        // Add event listeners to existing inputs
        document.querySelectorAll('.item-amount').forEach(input => {
            input.addEventListener('input', function() {
                calculateTotals();
                updatePreview();
            });
        });
        
        // Add event listeners to description inputs
        document.querySelectorAll('.item-description').forEach(input => {
            input.addEventListener('input', updatePreview);
        });
        
        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-item').forEach(btn => {
            btn.addEventListener('click', function() {
                if (itemsContainer.children.length > 1) {
                    this.closest('.item-row').remove();
                    calculateTotals();
                    updatePreview();
                } else {
                    alert('يجب أن تحتوي الفاتورة على صنف واحد على الأقل');
                }
            });
        });
        
        // Invoice form submission
        invoiceForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Validate form
            if (!validateInvoiceForm()) return;
            
            // Create invoice data
            const invoiceData = createInvoiceData();
            
            // Save invoice
            const saved = saveInvoice(invoiceData);
            
            if (saved) {
                // Populate print modal
                document.getElementById('print-invoice-number').textContent = invoiceData.number;
                document.getElementById('print-invoice-date').textContent = invoiceData.date;
                document.getElementById('print-subtotal').textContent = invoiceData.subtotal.toFixed(2);
                document.getElementById('print-tax').textContent = invoiceData.tax.toFixed(2);
                document.getElementById('print-total').textContent = invoiceData.total.toFixed(2);
                
                // Populate items in print modal
                const printItems = document.getElementById('print-items');
                printItems.innerHTML = '';
                
                invoiceData.items.forEach((item, idx) => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td class="border p-2 text-center">${idx + 1}</td>
                        <td class="border p-2">${item.description}</td>
                        <td class="border p-2 text-right">${item.amount.toFixed(2)}</td>
                        <td class="border p-2 text-right">${item.tax.toFixed(2)}</td>
                        <td class="border p-2 text-right">${item.total.toFixed(2)}</td>
                    `;
                    printItems.appendChild(tr);
                });
                
                // Show print modal
                printModal.classList.remove('hidden');
                
                // Reset form
                invoiceForm.reset();
                document.getElementById('invoice-date').valueAsDate = new Date();
                
                // Reset items container to one row
                itemsContainer.innerHTML = `
                    <tr class="item-row">
                        <td class="border p-3">
                            <input type="text" class="item-description w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="وصف الصنف">
                        </td>
                        <td class="border p-3">
                            <input type="number" class="item-amount w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500" placeholder="0.00" min="0" step="0.01">
                        </td>
                        <td class="border p-3">
                            <span class="tax-amount">0.00</span>
                        </td>
                        <td class="border p-3">
                            <span class="total-amount">0.00</span>
                        </td>
                        <td class="border p-3 text-center">
                            <button type="button" class="remove-item text-red-500 hover:text-red-700 action-btn">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
                
                // Re-add event listeners
                document.querySelectorAll('.item-amount').forEach(input => {
                    input.addEventListener('input', function() {
                        calculateTotals();
                        updatePreview();
                    });
                });
                
                document.querySelectorAll('.item-description').forEach(input => {
                    input.addEventListener('input', updatePreview);
                });
                
                document.querySelectorAll('.remove-item').forEach(btn => {
                    btn.addEventListener('click', function() {
                        if (itemsContainer.children.length > 1) {
                            this.closest('.item-row').remove();
                            calculateTotals();
                            updatePreview();
                        } else {
                            alert('يجب أن تحتوي الفاتورة على صنف واحد على الأقل');
                        }
                    });
                });
                
                // Reset totals
                document.getElementById('subtotal').textContent = '0.00';
                document.getElementById('total-tax').textContent = '0.00';
                document.getElementById('grand-total').textContent = '0.00';
                
                // Reset preview
                updatePreview();
                
                // Update dashboard and invoices list
                updateDashboard();
                renderInvoicesList();
            }
        });
        
        // Close print modal
        closePrintBtn.addEventListener('click', function() {
            printModal.classList.add('hidden');
        });
        
        // Close view modal
        closeViewBtn.addEventListener('click', function() {
            viewModal.classList.add('hidden');
        });
        
        // Print button in modal
        printButton.addEventListener('click', function() {
            window.print();
        });
        
        // Download PDF button
        downloadPdfBtn.addEventListener('click', generatePDF);
        
        // Print from view modal
        printFromViewBtn.addEventListener('click', function() {
            if (currentViewInvoiceIndex !== -1) {
                printInvoice(currentViewInvoiceIndex);
                viewModal.classList.add('hidden');
            }
        });
        
        // Print dashboard
        printDashboardBtn.addEventListener('click', printDashboard);
        
        // Clear all invoices
        clearAllBtn.addEventListener('click', clearAllInvoices);
        
        // Refresh invoices list
        refreshInvoicesBtn.addEventListener('click', function() {
            renderInvoicesList();
            showNotification('تم تحديث قائمة الفواتير', 'success');
        });
        
        // Export to CSV
        exportCsvBtn.addEventListener('click', exportToCSV);
        
        // Initialize
        document.addEventListener('DOMContentLoaded', function() {
            // Set current date as default
            document.getElementById('invoice-date').valueAsDate = new Date();
            
            // Add event listeners for form inputs
            document.getElementById('invoice-number').addEventListener('input', updatePreview);
            document.getElementById('invoice-date').addEventListener('change', updatePreview);
            
            // Initialize dashboard
            updateDashboard();
            
            // Show invoice tab by default
            switchTab('invoice');
        });