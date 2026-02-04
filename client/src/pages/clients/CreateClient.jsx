import React, { useState } from 'react';
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import { useNavigate } from 'react-router-dom';
import {
  Building,
  Mail,
  Phone,
  Hash,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import { Button } from "@/components/ui/button";

// Validation Schema
const clientSchema = Yup.object({
  name: Yup.string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be less than 100 characters")
    .required("Client name is required"),

  email: Yup.string()
    .email("Please enter a valid email address")
    .required("Email is required"),

  phone: Yup.string()
    .matches(/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number")
    .optional(),

  uniqueCode: Yup.string()
    .min(2, "Unique code must be at least 2 characters")
    .max(10, "Unique code must be less than 10 characters")
    .matches(/^[A-Z0-9]+$/, "Unique code can only contain uppercase letters and numbers")
    .required("Unique code is required"),
});

const CreateClient = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch
  } = useForm({
    resolver: yupResolver(clientSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      uniqueCode: ""
    }
  });

  // Generate unique code suggestion based on name
  const watchedName = watch("name");
  const generateUniqueCode = (name) => {
    if (!name) return "";
    return name
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .slice(0, 5);
  };

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setApiError("");

    try {
      // API call to create client
      const response = await fetch('/api/v1/clients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          superAdminId: 1, // TODO: Get from auth context when authentication is implemented
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create client');
      }

      await response.json();

      setSubmitSuccess(true);
      reset();

      // Redirect after success
      setTimeout(() => {
        navigate('/superadmin/organizations');
      }, 2000);

    } catch (error) {
      setApiError(error.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess) {
    return (
      <div className="p-4 sm:p-6">
        <div className="max-w-2xl mx-auto">
          <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-green-900 mb-2">Client Created Successfully!</h2>
            <p className="text-green-700 mb-6">
              The new client has been created and is ready to use the platform.
            </p>
            <div className="flex gap-4 justify-center">
              <Button
                onClick={() => navigate('/superadmin/organizations')}
                className="bg-green-600 hover:bg-green-700"
              >
                View Organizations
              </Button>
              <Button
                onClick={() => setSubmitSuccess(false)}
                variant="outline"
              >
                Create Another
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            onClick={() => navigate('/superadmin/organizations')}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Organizations
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Create New Client</h1>
            <p className="text-gray-600 mt-1">Add a new organization to the platform</p>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

            {/* Client Name */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Building className="w-4 h-4" />
                Client Name *
              </label>
              <input
                {...register("name")}
                type="text"
                placeholder="Enter organization name"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  errors.name ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.name && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {errors.name.message}
                </div>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Mail className="w-4 h-4" />
                Email Address *
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="client@example.com"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  errors.email ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.email && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {errors.email.message}
                </div>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Phone className="w-4 h-4" />
                Phone Number
              </label>
              <input
                {...register("phone")}
                type="tel"
                placeholder="+91 9876543210"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  errors.phone ? 'border-red-300' : 'border-gray-300'
                }`}
              />
              {errors.phone && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {errors.phone.message}
                </div>
              )}
            </div>

            {/* Unique Code */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Hash className="w-4 h-4" />
                Unique Code *
              </label>
              <div className="space-y-2">
                <input
                  {...register("uniqueCode")}
                  type="text"
                  placeholder="RVE"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors uppercase ${
                    errors.uniqueCode ? 'border-red-300' : 'border-gray-300'
                  }`}
                />
                {watchedName && !watch("uniqueCode") && (
                  <p className="text-xs text-gray-500">
                    Suggested: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{generateUniqueCode(watchedName)}</span>
                  </p>
                )}
              </div>
              {errors.uniqueCode && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {errors.uniqueCode.message}
                </div>
              )}
              <p className="text-xs text-gray-500">
                This code will be used to generate unique customer IDs (e.g., RVE0001, RVE0002)
              </p>
            </div>

            {/* API Error */}
            {apiError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-red-700">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <span className="font-medium">Error:</span>
                  <span>{apiError}</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Client...
                  </>
                ) : (
                  <>
                    <Building className="w-4 h-4 mr-2" />
                    Create Client
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={() => navigate('/superadmin/organizations')}
                variant="outline"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateClient;
