import React from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

const FormContainer = ({
  children,
  onSubmit,
  validationSchema,
  defaultValues = {},
  mode = 'onTouched',
  className = '',
  ...props
}) => {
  const methods = useForm({
    mode,
    resolver: validationSchema ? yupResolver(validationSchema) : undefined,
    defaultValues
  });

  const handleSubmit = methods.handleSubmit(async (data) => {
    if (onSubmit) {
      await onSubmit(data, methods);
    }
  });

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={handleSubmit}
        className={className}
        {...props}
      >
        {children}
      </form>
    </FormProvider>
  );
};

export default FormContainer;
