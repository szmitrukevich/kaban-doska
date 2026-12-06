export class FieldValidationError extends Error {
  readonly fieldName: string;
  readonly index: number;

  constructor(fieldName: string, message: string, index = 0) {
    super(message);
    this.fieldName = fieldName;
    this.index = index;
  }
}
