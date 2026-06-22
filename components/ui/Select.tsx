import { forwardRef, type SelectHTMLAttributes } from "react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, className, id, name, placeholder, children, ...rest }, ref) => {
    const selectId = id || name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          name={name}
          className={`block w-full rounded-lg border-0 px-3.5 py-2.5 text-[15px] text-slate-900 shadow-sm ring-1 ring-inset transition focus:ring-2 ${
            error
              ? "ring-rose-400 focus:ring-rose-500"
              : "ring-slate-300 focus:ring-violet-600"
          } ${className ?? ""}`}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="">{placeholder}</option>
          )}
          {children}
        </select>
        {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
        {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
      </div>
    );
  },
);
Select.displayName = "Select";
