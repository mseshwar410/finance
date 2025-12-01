import React from 'react';

export default function Authorization() {
  return (
    <div className="p-3 sm:p-4 md:p-4 sm:p-6">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-sm p-3 sm:p-4 md:p-4 sm:p-6 border border-gray-200">
        <h1 className="text-lg sm:text-xl sm:text-2xl font-bold text-gray-800 mb-3 sm:mb-4">Authorization</h1>
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-4 sm:p-6 md:p-8 text-center">
          <div className="text-4xl sm:text-5xl md:text-6xl mb-3 sm:mb-4">✅</div>
          <h2 className="text-lg sm:text-xl font-semibold text-gray-700 mb-2">Approve / Reapprove</h2>
          <p className="text-sm sm:text-base text-gray-600">Authorization and approval functionality will be available soon.</p>
        </div>
      </div>
    </div>
  );
}
