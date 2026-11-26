import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Input } from './ui/input';
import { PasswordInput } from './ui/password-input';

type InputProps = React.ComponentProps<typeof Input>;

/** An Input wired to react-hook-form; `clean` filters what is typed (e.g. digits only). */
export function FormInput<T extends FieldValues>({
  control,
  name,
  clean,
  password,
  ...props
}: Omit<InputProps, 'value' | 'onChangeText' | 'error'> & {
  control: Control<T>;
  name: Path<T>;
  clean?: (text: string) => string;
  password?: boolean;
}) {
  const { field, fieldState } = useController({ control, name });
  const shared = {
    value: field.value as string,
    onChangeText: (t: string) => field.onChange(clean ? clean(t) : t),
    onBlur: field.onBlur,
    error: fieldState.error?.message,
  };
  if (password) return <PasswordInput {...props} {...shared} />;
  return <Input {...props} {...shared} />;
}
