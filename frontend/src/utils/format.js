/**
 * Format a number into Indonesian Rupiah (IDR) currency string
 * @param {number|string} amount Amount to format
 * @returns {string} e.g. Rp 1.500.000
 */
export const formatRupiah = (amount) => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numericAmount) || numericAmount === null) {
    return 'Rp 0';
  }
  
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numericAmount);
};

/**
 * Format date string into Indonesian standard date format
 * @param {string} dateString YYYY-MM-DD format date
 * @returns {string} e.g. 21 Mei 2026
 */
export const formatDate = (dateString) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
};

/**
 * Format date time string into localized Indonesian format
 * @param {string} dateTimeString ISO timestamp
 * @returns {string} e.g. 21 Mei 2026, 08:33
 */
export const formatDateTime = (dateTimeString) => {
  if (!dateTimeString) return '-';
  const date = new Date(dateTimeString);
  if (isNaN(date.getTime())) return dateTimeString;

  const datePart = formatDate(dateTimeString);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${datePart}, ${hours}:${minutes} WIB`;
};
