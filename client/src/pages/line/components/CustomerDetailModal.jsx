import React from 'react';
import { Phone, User } from 'lucide-react';
import { Avatar, AvatarFallback } from '~/components/ui/avatar';
import { AddressMapPin } from '~/components/ui/AddressMapPin';
import { renderAddressWithGpsLink } from '~/utils/mapUtils';
import Modal from '@/components/ui/Modal';

export default function CustomerDetailModal({ isOpen, onClose, customer }) {
  if (!customer) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Customer Details"
      icon={User}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-slate-700">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 bg-blue-50 text-blue-600 font-semibold border border-blue-100 flex items-center justify-center text-sm rounded-full shrink-0">
              <AvatarFallback>
                {customer.customerName?.charAt(0).toUpperCase() || 'C'}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Name</div>
              <div className="text-base font-extrabold text-slate-800">{customer.customerName}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-100">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer ID</div>
            <div className="text-sm font-bold text-slate-800 mt-0.5">{customer.customerCode}</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mobile Number</div>
            {customer.mobile ? (
              <a
                href={`tel:${customer.mobile}`}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 mt-0.5"
              >
                <Phone size={13} className="text-blue-500" />
                <span>{customer.mobile}</span>
              </a>
            ) : (
              <div className="text-sm font-bold text-slate-800 mt-0.5">N/A</div>
            )}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <AddressMapPin address={customer.address} size={14} />
            <span>Address</span>
          </div>
          <div className="text-sm text-slate-600 mt-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap break-words leading-relaxed min-h-[60px]">
            {customer.address ? renderAddressWithGpsLink(customer.address) : 'No address details provided.'}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 flex justify-end">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition shadow-xs cursor-pointer"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}
