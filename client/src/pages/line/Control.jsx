import React, { useState } from 'react';
import { toast } from 'sonner';
import { Download, Upload, FileText, CheckCircle2, AlertTriangle, RefreshCw, FileSpreadsheet, AlertCircle, Trash2 } from 'lucide-react';
import { LineSelect } from '~components/forms';
import { useImportAccountsMutation } from '~services/apiSlice';

export default function LineControl() {
  const [selectedLine, setSelectedLine] = useState('');
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState([]);
  const [importResults, setImportResults] = useState(null);
  const [importAccounts, { isLoading: isImporting }] = useImportAccountsMutation();

  const handleDownloadTemplate = () => {
    const headers = ['Account Number', 'Name', 'Open Date', 'Loan Amount', 'Interest Amount', 'paid Amount'];
    const rows = [
      ['1', 'John Doe', '01-07-2026', '10000', '1000', '11000'],
      ['2', 'Jane Smith', '01-07-2026', '5000', '500', '4500'],
      ['3', 'Raj Kumar', '02-07-2026', '20000', '2000', '18000']
    ];
    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "sample_loan_import.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Sample CSV template downloaded!');
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      toast.error('Please upload a valid .csv file');
      return;
    }

    setFile(selectedFile);
    setImportResults(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      parseCSV(text);
    };
    reader.readAsText(selectedFile);

    // Reset the input's native value so selecting the same file triggers onChange again
    e.target.value = '';
  };

  const parseCSV = (text) => {
    try {
      const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
      if (lines.length <= 1) {
        toast.error('The uploaded CSV file is empty.');
        return;
      }

      const rows = [];

      for (let i = 1; i < lines.length; i++) {
        const columns = lines[i].split(',').map(c => c.trim());
        if (columns.length < 6) continue;

        rows.push({
          rowNum: i + 1,
          accountNo: columns[0],
          name: columns[1],
          openDate: columns[2],
          loanAmount: columns[3],
          interestAmount: columns[4],
          paidAmount: columns[5]
        });
      }

      setParsedData(rows);
      toast.success(`Successfully parsed ${rows.length} rows from file.`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to parse CSV file. Please check formatting.');
    }
  };

  const handleCellChange = (index, field, value) => {
    setParsedData(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleRemoveRow = (index) => {
    setParsedData(prev => {
      const updated = prev.filter((_, i) => i !== index);
      if (updated.length === 0) {
        setFile(null);
      }
      return updated;
    });
    toast.success('Row removed from preview');
  };

  const handleImport = async () => {
    if (!selectedLine) {
      toast.error('Please select a Line Number first.');
      return;
    }
    if (parsedData.length === 0) {
      toast.error('No parsed data available to import.');
      return;
    }

    try {
      const payload = {
        lineNumber: parseInt(selectedLine, 10),
        accounts: parsedData
      };

      const response = await importAccounts(payload).unwrap();
      const reportData = response.data || response;
      setImportResults(reportData);
      toast.success(reportData.message || 'Import process finished!');

      if (reportData.failedCount > 0) {
        const failedRows = reportData.results.filter(r => r.status === 'ERROR');
        const remainingFailedData = parsedData.map(row => {
          const match = failedRows.find(fr => fr.rowNum === row.rowNum);
          if (match) {
            return { ...row, error: match.message };
          }
          return null;
        }).filter(Boolean);
        setParsedData(remainingFailedData);
      } else {
        setFile(null);
        setParsedData([]);
      }
    } catch (error) {
      console.error(error);
      const errMsg = error?.data?.message || 'Failed to import accounts. Please verify file content.';
      toast.error(errMsg);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="text-indigo-600 animate-pulse" size={28} />
            Line Data Control & Import
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Import customers and loan accounts directly into a selected line via CSV file.
          </p>
        </div>

        <button
          onClick={handleDownloadTemplate}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-indigo-200 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-100/50 text-sm font-semibold transition-all"
        >
          <Download size={16} />
          Download Sample CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6 h-fit">
          <h2 className="text-base font-bold text-slate-800 pb-3 border-b border-slate-100">
            Import Settings
          </h2>

          <div className="space-y-1.5">
            <LineSelect
              label="Select Destination Line"
              value={selectedLine}
              onChange={(e) => {
                setSelectedLine(e.target.value);
                setImportResults(null);
              }}
              placeholder="Choose a Line"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">Upload File (.csv)</label>
            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-6 text-center cursor-pointer transition-colors relative group">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
                  <Upload size={20} />
                </div>
                {file ? (
                  <div className="text-sm font-semibold text-slate-700 truncate max-w-full">
                    {file.name}
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-medium text-slate-600">Click to upload CSV</span>
                    <span className="text-xs text-slate-400">Drag & drop files here</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={handleImport}
            disabled={isImporting || !selectedLine || parsedData.length === 0}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
          >
            {isImporting ? (
              <>
                <RefreshCw className="animate-spin" size={16} />
                Importing...
              </>
            ) : (
              'Start Import'
            )}
          </button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col min-h-[300px]">
          {importResults ? (
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="text-green-500" size={18} />
                  Import Execution Report
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                    {importResults.importedCount + importResults.failedCount} Processed
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-100">
                    {importResults.importedCount} Succeeded
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-100">
                    {importResults.failedCount} Failed
                  </span>
                  <button
                    onClick={() => setImportResults(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors text-xs font-semibold"
                  >
                    Clear Report
                  </button>
                </div>
              </div>

              {importResults.failedCount > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2">
                  <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
                  <div>
                    <span className="font-bold">Attention:</span> {importResults.failedCount} row(s) failed during validation and were not imported. Review the error details below.
                  </div>
                </div>
              )}

              <div className="overflow-auto max-h-[500px] flex-1 rounded-xl border border-slate-100">
                <table className="w-full min-w-[600px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider sticky top-0 z-10">
                      <th className="p-3 pl-4">Row</th>
                      <th className="p-3">Acc No</th>
                      <th className="p-3">Customer Name</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 pr-4">Message / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {importResults.results?.map((res, index) => (
                      <tr key={index} className={`hover:bg-slate-50/50 transition-colors ${res.status === 'ERROR' ? 'bg-red-50/20' : ''}`}>
                        <td className="p-3 pl-4 text-slate-400">#{res.rowNum}</td>
                        <td className="p-3 font-semibold text-slate-900">{res.accountNo}</td>
                        <td className="p-3">{res.customerName}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${res.status === 'SUCCESS'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                            }`}>
                            {res.status}
                          </span>
                        </td>
                        <td className={`p-3 pr-4 ${res.status === 'SUCCESS' ? 'text-slate-500 font-normal' : 'text-red-600 font-bold'}`}>
                          {res.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 mb-4 gap-2">
                <h2 className="text-base font-bold text-slate-800">
                  CSV Preview & Feasibility Check
                </h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 w-fit">
                  {parsedData.length} Records Found
                </span>
              </div>

              {parsedData.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                  <FileText className="text-slate-300 mb-2 animate-bounce" size={40} />
                  <p className="text-sm font-semibold text-slate-500">No data parsed yet</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs leading-relaxed">
                    Choose a line and upload a CSV file to inspect data compatibility before committing to the database.
                  </p>
                </div>
              ) : (
                <div className="overflow-auto max-h-[500px] flex-1 rounded-xl border border-slate-100">
                  <table className="w-full min-w-[800px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider sticky top-0 z-10">
                        <th className="p-3 pl-4">Row</th>
                        <th className="p-3">Acc No</th>
                        <th className="p-3">Customer Name</th>
                        <th className="p-3">Open Date</th>
                        <th className="p-3 text-right">Loan (₹)</th>
                        <th className="p-3 text-right">Interest (₹)</th>
                        <th className="p-3 text-right">Paid (₹)</th>
                        {parsedData.some(r => r.error) && (
                          <th className="p-3 text-red-500">Error Message</th>
                        )}
                        <th className="p-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {parsedData.map((row, index) => {
                        const isRowFailed = !!row.error;
                        return (
                          <tr
                            key={index}
                            className={`hover:bg-slate-50/50 transition-colors ${isRowFailed ? 'bg-red-50/30 hover:bg-red-50/40' : ''
                              }`}
                          >
                            <td className="p-3 pl-4 text-slate-400 font-bold">#{row.rowNum}</td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.accountNo || ''}
                                onChange={(e) => handleCellChange(index, 'accountNo', e.target.value)}
                                className={`w-16 bg-slate-50/50 hover:bg-slate-100 focus:bg-white border rounded-lg px-2 py-1 transition-all text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500/20 ${isRowFailed && !row.accountNo ? 'border-red-300 text-red-900' : 'border-slate-200/60 text-slate-800'
                                  }`}
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.name || ''}
                                onChange={(e) => handleCellChange(index, 'name', e.target.value)}
                                className="w-full min-w-[120px] bg-slate-50/50 hover:bg-slate-100 focus:bg-white border border-slate-200/60 focus:border-indigo-500 rounded-lg px-2 py-1 transition-all text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={row.openDate || ''}
                                onChange={(e) => handleCellChange(index, 'openDate', e.target.value)}
                                className="w-24 bg-slate-50/50 hover:bg-slate-100 focus:bg-white border border-slate-200/60 focus:border-indigo-500 rounded-lg px-2 py-1 transition-all text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                                placeholder="DD-MM-YYYY"
                              />
                            </td>
                            <td className="p-2 text-right">
                              <input
                                type="number"
                                value={row.loanAmount ?? ''}
                                onChange={(e) => handleCellChange(index, 'loanAmount', e.target.value)}
                                className="w-20 bg-slate-50/50 hover:bg-slate-100 focus:bg-white border border-slate-200/60 focus:border-indigo-500 rounded-lg px-2 py-1 transition-all text-xs text-right font-medium text-emerald-600 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </td>
                            <td className="p-2 text-right">
                              <input
                                type="number"
                                value={row.interestAmount ?? ''}
                                onChange={(e) => handleCellChange(index, 'interestAmount', e.target.value)}
                                className="w-20 bg-slate-50/50 hover:bg-slate-100 focus:bg-white border border-slate-200/60 focus:border-indigo-500 rounded-lg px-2 py-1 transition-all text-xs text-right font-medium text-amber-600 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </td>
                            <td className="p-2 text-right">
                              <input
                                type="number"
                                value={row.paidAmount ?? ''}
                                onChange={(e) => handleCellChange(index, 'paidAmount', e.target.value)}
                                className="w-20 bg-slate-50/50 hover:bg-slate-100 focus:bg-white border border-slate-200/60 focus:border-indigo-500 rounded-lg px-2 py-1 transition-all text-xs text-right font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500/20"
                              />
                            </td>
                            {parsedData.some(r => r.error) && (
                              <td className="p-3 text-red-600 font-bold max-w-[200px] truncate" title={row.error}>
                                {row.error || '-'}
                              </td>
                            )}
                            <td className="p-3 text-center">
                              <button
                                onClick={() => handleRemoveRow(index)}
                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                title="Remove row"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
