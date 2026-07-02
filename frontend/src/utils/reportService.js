import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// Format currency helper
const formatCurrency = (val, currencySymbol = '$') => {
  const num = parseFloat(val);
  if (isNaN(num)) return `${currencySymbol}0.00`;
  return `${currencySymbol}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Programmatically draw the premium gold badge logo on the document
const drawLogo = (doc, x, y) => {
  // Circular outer gold ring
  doc.setFillColor(197, 160, 89); // var(--primary-gold)
  doc.circle(x, y, 12, 'F');

  // Inner black circle for contrast
  doc.setFillColor(26, 26, 26); // var(--bg-dark)
  doc.circle(x, y, 10.5, 'F');

  // Inner gold shield/circle
  doc.setFillColor(197, 160, 89);
  doc.circle(x, y, 9, 'F');

  // Text inside the badge
  doc.setTextColor(255, 255, 255); // White text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('AU', x, y + 3, { align: 'center' });
};

// Main function to generate PDF reports
export const generateReportPDF = (reportType, data, userDetails = {}) => {
  const doc = new jsPDF();
  const userName = userDetails.fullName || userDetails.email || 'AU Emerald Customer';
  const userEmail = userDetails.email || '';
  const country = userDetails.country || 'United States';
  const currencySymbol = userDetails.currencySymbol || '$';

  // 1. Header Section
  drawLogo(doc, 22, 22);

  doc.setTextColor(26, 26, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('AU EMERALD', 38, 21);

  doc.setTextColor(197, 160, 89);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('PREMIUM PRECIOUS METALS & ASSETS PLATFORM', 38, 26);

  // Divider Line
  doc.setDrawColor(224, 222, 201); // Light gold/border line
  doc.setLineWidth(0.5);
  doc.line(15, 35, 195, 35);

  // 2. Report Meta Info
  doc.setTextColor(26, 26, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const titleMap = {
    'transaction-history': 'Transaction History Report',
    'deposit-history': 'Deposits History Report',
    'withdrawal-history': 'Withdrawals History Report',
    'wallet-summary': 'Wallet & Portfolio Summary',
    'savings-summary': 'Precious Metal Savings Summary',
    'goal-savings': 'Goal-Based Savings Report',
    'auto-savings': 'Auto-Savings Plan Configurations',
    'user-report': `Customer Account Report: ${userName}`,
    'admin-report': 'AU Emerald System Operations Audit',
    'users-admin': 'Registered Customers Report',
    'transactions-admin': 'Platform Transactions & Cashflows Report',
    'savings-admin': 'Precious Metal Savings & Goals Report'
  };
  const title = titleMap[reportType] || 'Financial Activity Report';
  doc.text(title, 15, 45);

  // Metadata Panel
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated On: ${new Date().toLocaleString()}`, 15, 51);
  doc.text(`Client Name: ${userName}`, 15, 56);
  if (userEmail) doc.text(`Client Email: ${userEmail}`, 15, 61);
  doc.text(`Region/Country: ${country}`, 15, 66);

  // Horizontal separator before table
  doc.line(15, 71, 195, 71);

  let startY = 78;

  // 3. Render Tables / Content based on Report Type
  if (reportType === 'transaction-history') {
    const tableHeaders = [['Date', 'Type', 'Amount', 'Fee', 'Tax Paid', 'Final Amount', 'Description']];
    let totalTax = 0;
    let totalPrincipal = 0;
    let totalFinal = 0;

    const tableRows = data.map(tx => {
      const amt = parseFloat(tx.amount || 0);
      const fee = parseFloat(tx.fee || 0);
      const tax = parseFloat(tx.tax_amount || 0);
      const finalAmt = parseFloat(tx.final_amount || tx.net_amount || 0);

      totalPrincipal += tx.type === 'deposit' ? amt : -amt;
      totalTax += tax;
      totalFinal += tx.type === 'deposit' ? finalAmt : -finalAmt;

      return [
        new Date(tx.created_at).toLocaleString(),
        tx.type.toUpperCase(),
        formatCurrency(tx.amount, currencySymbol),
        formatCurrency(tx.fee, currencySymbol),
        tx.tax_amount > 0 ? `${formatCurrency(tx.tax_amount, currencySymbol)} (${tx.tax_percentage}%)` : '$0.00',
        formatCurrency(finalAmt, currencySymbol),
        tx.description || ''
      ];
    });

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }, // gold headers
      styles: { fontSize: 8 },
      margin: { left: 15, right: 15 }
    });

    // Summary Box
    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Summary Totals:', 15, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Net Principal Flow: ${formatCurrency(totalPrincipal, currencySymbol)}`, 15, finalY + 6);
    doc.text(`Total Tax Paid: ${formatCurrency(totalTax, currencySymbol)}`, 15, finalY + 12);
    doc.text(`Net Settlement: ${formatCurrency(totalFinal, currencySymbol)}`, 15, finalY + 18);

  } else if (reportType === 'deposit-history') {
    const tableHeaders = [['Date', 'Amount', 'Tax Name', 'Tax Rate', 'Tax Paid', 'Total Payable']];
    let totalDeposits = 0;
    let totalTax = 0;
    let totalPaid = 0;

    const tableRows = data
      .filter(tx => tx.type === 'deposit')
      .map(tx => {
        const amt = parseFloat(tx.amount || 0);
        const tax = parseFloat(tx.tax_amount || 0);
        const finalAmt = parseFloat(tx.final_amount || tx.net_amount || 0);

        totalDeposits += amt;
        totalTax += tax;
        totalPaid += finalAmt;

        return [
          new Date(tx.created_at).toLocaleString(),
          formatCurrency(tx.amount, currencySymbol),
          tx.tax_name || 'N/A',
          tx.tax_percentage ? `${tx.tax_percentage}%` : '0%',
          formatCurrency(tx.tax_amount, currencySymbol),
          formatCurrency(finalAmt, currencySymbol)
        ];
      });

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] },
      styles: { fontSize: 8.5 }
    });

    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFont('helvetica', 'bold');
    doc.text('Deposits Totals:', 15, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Deposited: ${formatCurrency(totalDeposits, currencySymbol)}`, 15, finalY + 6);
    doc.text(`Total Tax Paid: ${formatCurrency(totalTax, currencySymbol)}`, 15, finalY + 12);
    doc.text(`Total Paid Out: ${formatCurrency(totalPaid, currencySymbol)}`, 15, finalY + 18);

  } else if (reportType === 'withdrawal-history') {
    const tableHeaders = [['Date', 'Amount', 'Service Fee (1.5%)', 'Tax Withheld', 'Net Amount Received']];
    let totalWithdrawals = 0;
    let totalFees = 0;
    let totalTax = 0;
    let totalReceived = 0;

    const tableRows = data
      .filter(tx => tx.type === 'withdrawal')
      .map(tx => {
        const amt = parseFloat(tx.amount || 0);
        const fee = parseFloat(tx.fee || 0);
        const tax = parseFloat(tx.tax_amount || 0);
        const finalAmt = parseFloat(tx.final_amount || tx.net_amount || 0);

        totalWithdrawals += amt;
        totalFees += fee;
        totalTax += tax;
        totalReceived += finalAmt;

        return [
          new Date(tx.created_at).toLocaleString(),
          formatCurrency(tx.amount, currencySymbol),
          formatCurrency(tx.fee, currencySymbol),
          tx.tax_amount > 0 ? `${formatCurrency(tx.tax_amount, currencySymbol)} (${tx.tax_percentage}%)` : '$0.00',
          formatCurrency(finalAmt, currencySymbol)
        ];
      });

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] },
      styles: { fontSize: 8.5 }
    });

    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFont('helvetica', 'bold');
    doc.text('Withdrawals Totals:', 15, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Debited: ${formatCurrency(totalWithdrawals, currencySymbol)}`, 15, finalY + 6);
    doc.text(`Total Fees Charged: ${formatCurrency(totalFees, currencySymbol)}`, 15, finalY + 12);
    doc.text(`Total Tax Withheld: ${formatCurrency(totalTax, currencySymbol)}`, 15, finalY + 18);
    doc.text(`Total Net Received: ${formatCurrency(totalReceived, currencySymbol)}`, 15, finalY + 24);

  } else if (reportType === 'wallet-summary') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Account Balance Details', 15, startY);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Available Wallet Balance: ${formatCurrency(data.balance, currencySymbol)}`, 15, startY + 8);
    doc.text(`KYC Status: ${data.profile?.kyc_status?.toUpperCase() || 'UNVERIFIED'}`, 15, startY + 14);

    // Render recent transaction logs table inside summary
    doc.setFont('helvetica', 'bold');
    doc.text('Recent Platform Activities', 15, startY + 24);
    
    const tableHeaders = [['Date', 'Type', 'Amount', 'Fee', 'Tax Paid', 'Final Amount']];
    const tableRows = (data.recentTransactions || []).slice(0, 10).map(tx => [
      new Date(tx.created_at).toLocaleString(),
      tx.type.toUpperCase(),
      formatCurrency(tx.amount, currencySymbol),
      formatCurrency(tx.fee, currencySymbol),
      formatCurrency(tx.tax_amount, currencySymbol),
      formatCurrency(tx.final_amount || tx.net_amount, currencySymbol)
    ]);

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY + 28,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'goal-savings') {
    const tableHeaders = [['Goal Name', 'Target Amount', 'Saved Amount', 'Progress', 'Target Date']];
    let totalTarget = 0;
    let totalSaved = 0;

    const tableRows = data.map(g => {
      const tgt = parseFloat(g.target_amount || 0);
      const saved = parseFloat(g.saved_amount || 0);
      totalTarget += tgt;
      totalSaved += saved;
      const pct = tgt > 0 ? Math.min(100, Math.round((saved / tgt) * 100)) : 0;

      return [
        g.name,
        formatCurrency(tgt, currencySymbol),
        formatCurrency(saved, currencySymbol),
        `${pct}%`,
        g.target_date ? new Date(g.target_date).toLocaleDateString() : 'No Target Date'
      ];
    });

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFont('helvetica', 'bold');
    doc.text('Goal Savings Totals:', 15, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cumulative Target: ${formatCurrency(totalTarget, currencySymbol)}`, 15, finalY + 6);
    doc.text(`Cumulative Saved: ${formatCurrency(totalSaved, currencySymbol)}`, 15, finalY + 12);

  } else if (reportType === 'auto-savings') {
    const tableHeaders = [['Auto Plan Amount', 'Frequency', 'Status', 'Start Date', 'Updated Date']];
    const tableRows = data.map(p => [
      formatCurrency(p.amount, currencySymbol),
      p.frequency ? p.frequency.toUpperCase() : 'MONTHLY',
      p.active ? 'ACTIVE' : 'INACTIVE',
      new Date(p.created_at).toLocaleDateString(),
      new Date(p.updated_at).toLocaleDateString()
    ]);

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'savings-summary') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Auto Savings Plans Configurations', 15, startY);

    const autoRows = (data.autoPlans || []).map(p => [
      formatCurrency(p.amount, currencySymbol),
      p.frequency?.toUpperCase() || 'MONTHLY',
      p.active ? 'ACTIVE' : 'INACTIVE',
      new Date(p.updated_at).toLocaleDateString()
    ]);

    autoTable(doc, {
      head: [['Plan Amount', 'Frequency', 'Status', 'Last Configured']],
      body: autoRows,
      startY: startY + 6,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

    let nextY = doc.lastAutoTable.finalY + 12;
    doc.setFont('helvetica', 'bold');
    doc.text('Savings Goals Progress', 15, nextY);

    const goalRows = (data.goals || []).map(g => {
      const tgt = parseFloat(g.target_amount || 0);
      const saved = parseFloat(g.saved_amount || 0);
      const pct = tgt > 0 ? Math.min(100, Math.round((saved / tgt) * 100)) : 0;
      return [
        g.name,
        formatCurrency(tgt, currencySymbol),
        formatCurrency(saved, currencySymbol),
        `${pct}%`
      ];
    });

    autoTable(doc, {
      head: [['Goal Name', 'Target Amount', 'Current Saved', 'Completion Rate']],
      body: goalRows,
      startY: nextY + 6,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'user-report') {
    doc.setFont('helvetica', 'bold');
    doc.text('User Profile Details', 15, startY);
    doc.setFont('helvetica', 'normal');
    doc.text(`Verification Status: ${data.profile?.kyc_status?.toUpperCase() || 'UNVERIFIED'}`, 15, startY + 6);
    doc.text(`Mobile Number: ${data.profile?.phone_number || 'Not Configured'}`, 15, startY + 12);
    doc.text(`Active Savings Balance: ${formatCurrency(data.balance || 0, currencySymbol)}`, 15, startY + 18);

    doc.setFont('helvetica', 'bold');
    doc.text('User Operations History', 15, startY + 28);

    const txHeaders = [['Date', 'Type', 'Amount', 'Fee Charged', 'Tax Rate', 'Tax Paid', 'Final Amount']];
    const txRows = (data.transactions || []).map(tx => [
      new Date(tx.created_at).toLocaleString(),
      tx.type.toUpperCase(),
      formatCurrency(tx.amount, currencySymbol),
      formatCurrency(tx.fee, currencySymbol),
      tx.tax_percentage ? `${tx.tax_percentage}%` : '0%',
      formatCurrency(tx.tax_amount, currencySymbol),
      formatCurrency(tx.final_amount || tx.net_amount, currencySymbol)
    ]);

    autoTable(doc, {
      head: txHeaders,
      body: txRows,
      startY: startY + 32,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'users-admin') {
    const tableHeaders = [['Full Name', 'Email', 'KYC Status', 'Account Status', 'Registered Date']];
    const tableRows = data.map(u => [
      u.full_name || 'N/A',
      u.email || u.id || '',
      u.kyc_status?.toUpperCase() || 'PENDING',
      u.is_active !== false ? 'ACTIVE' : 'DEACTIVATED',
      u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'
    ]);

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'transactions-admin') {
    const tableHeaders = [['User', 'Date', 'Type', 'Amount', 'Fee Charged', 'Tax Paid', 'Final Amount']];
    const tableRows = data.map(tx => [
      tx.profiles?.full_name || 'System User',
      new Date(tx.created_at).toLocaleString(),
      tx.type.toUpperCase(),
      formatCurrency(tx.amount, currencySymbol),
      formatCurrency(tx.fee, currencySymbol),
      formatCurrency(tx.tax_amount, currencySymbol),
      formatCurrency(tx.final_amount || tx.net_amount, currencySymbol)
    ]);

    autoTable(doc, {
      head: tableHeaders,
      body: tableRows,
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'savings-admin') {
    const tableHeaders = [['User', 'Plan/Goal Type', 'Amount / Target', 'Frequency / Saved', 'Date Configured']];
    const autoRows = (data.autoPlans || []).map(p => [
      p.profiles?.full_name || 'System User',
      'Auto Savings Plan',
      formatCurrency(p.amount, currencySymbol),
      p.frequency?.toUpperCase() || 'MONTHLY',
      new Date(p.created_at).toLocaleDateString()
    ]);
    const goalRows = (data.goals || []).map(g => [
      g.profiles?.full_name || 'System User',
      `Goal: ${g.name}`,
      formatCurrency(g.target_amount, currencySymbol),
      `Saved: ${formatCurrency(g.saved_amount, currencySymbol)}`,
      new Date(g.created_at).toLocaleDateString()
    ]);

    autoTable(doc, {
      head: tableHeaders,
      body: [...autoRows, ...goalRows],
      startY: startY,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });

  } else if (reportType === 'admin-report') {
    doc.setFont('helvetica', 'bold');
    doc.text('Operational Stats Overview', 15, startY);

    doc.setFont('helvetica', 'normal');
    doc.text(`Total Platform Registrants: ${data.totalUsers || 0}`, 15, startY + 6);
    doc.text(`Total Verified Customers: ${data.verifiedUsers || 0}`, 15, startY + 12);
    doc.text(`Total Platform Deposits Count: ${data.depositsCount || 0}`, 15, startY + 18);
    doc.text(`Total Deposits Value: ${formatCurrency(data.totalDeposits || 0, currencySymbol)}`, 15, startY + 24);
    doc.text(`Total Withdrawals Value: ${formatCurrency(data.totalWithdrawals || 0, currencySymbol)}`, 15, startY + 30);
    doc.text(`Total Platform Tax Collected: ${formatCurrency(data.totalTaxCollected || 0, currencySymbol)}`, 15, startY + 36);

    doc.setFont('helvetica', 'bold');
    doc.text('Active Country Regulations configuration', 15, startY + 48);

    const rulesHeaders = [['Country Name', 'Code', 'Tax Name', 'Rate', 'Status']];
    const rulesRows = (data.taxRules || []).map(r => [
      r.country,
      r.country_code,
      r.tax_name,
      `${r.tax_percentage}%`,
      r.status.toUpperCase()
    ]);

    autoTable(doc, {
      head: rulesHeaders,
      body: rulesRows,
      startY: startY + 54,
      theme: 'grid',
      headStyles: { fillColor: [197, 160, 89], textColor: [255, 255, 255] }
    });
  }

  // 4. Footer Section
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('AU Emerald Financial Report. Confirmed & Secure Ledger.', 15, 287);
    doc.text(`Page ${i} of ${pageCount}`, 195, 287, { align: 'right' });
  }

  // 5. Trigger download
  const filename = `${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(filename);
};
