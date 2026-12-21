import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '../components';
import {
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactFormValues,
} from '../lib/contact';

const initialValues: ContactFormValues = { name: '', email: '', message: '' };

const fieldClasses =
  'mt-1.5 min-h-11 w-full rounded-field border border-border-strong bg-surface px-4 py-2 text-sm text-foreground placeholder:text-muted';

export default function ContactPage() {
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const handleChange =
    (field: ContactField) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => {
        if (!current[field]) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
      setSubmitted(false);
    };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateContact(values);
    if (!result.success) {
      setErrors(result.errors);
      setSubmitted(false);
      return;
    }

    setValues(initialValues);
    setErrors({});
    setSubmitted(true);
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <section className='mx-auto w-full max-w-3xl px-4 py-10 sm:px-6'>
      <h1 className='font-display text-3xl font-bold text-foreground'>Contacto</h1>
      <p className='mt-2 max-w-prose text-muted'>
        ¿Tienes una pregunta o comentario? Escríbenos y te responderemos a la brevedad.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit}
        className='mt-8 rounded-card border border-border bg-surface p-6 shadow-card sm:p-8'
      >
        {hasErrors ? (
          <p
            role='alert'
            className='mb-6 rounded-field border border-border bg-surface-muted p-4 text-sm text-danger'
          >
            Revisa los campos marcados antes de enviar.
          </p>
        ) : null}

        <div className='flex flex-col gap-5'>
          <div>
            <label htmlFor='contact-name' className='block text-sm font-medium text-foreground'>
              Nombre
            </label>
            <input
              id='contact-name'
              name='name'
              type='text'
              autoComplete='name'
              placeholder='Tu nombre'
              value={values.name}
              onChange={handleChange('name')}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              className={fieldClasses}
            />
            {errors.name ? (
              <p id='contact-name-error' className='mt-1.5 text-sm text-danger'>
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor='contact-email' className='block text-sm font-medium text-foreground'>
              Correo electrónico
            </label>
            <input
              id='contact-email'
              name='email'
              type='email'
              autoComplete='email'
              placeholder='tu@correo.com'
              value={values.email}
              onChange={handleChange('email')}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              className={fieldClasses}
            />
            {errors.email ? (
              <p id='contact-email-error' className='mt-1.5 text-sm text-danger'>
                {errors.email}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor='contact-message' className='block text-sm font-medium text-foreground'>
              Mensaje
            </label>
            <textarea
              id='contact-message'
              name='message'
              rows={5}
              placeholder='Cuéntanos en qué podemos ayudarte'
              value={values.message}
              onChange={handleChange('message')}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? 'contact-message-error' : undefined}
              className={`${fieldClasses} resize-y`}
            />
            {errors.message ? (
              <p id='contact-message-error' className='mt-1.5 text-sm text-danger'>
                {errors.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className='mt-6 flex flex-wrap items-center gap-3'>
          <Button type='submit'>Enviar mensaje</Button>
          {submitted ? (
            <p role='status' aria-live='polite' className='text-sm font-medium text-accent-text'>
              ¡Gracias! Tu mensaje fue validado. Esta demostración no envía datos a un servidor.
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
