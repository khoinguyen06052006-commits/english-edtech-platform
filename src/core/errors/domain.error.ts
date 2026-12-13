export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string = 'DOMAIN_ERROR'
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string, identifier?: string) {
    super(
      identifier ? `${entity} (${identifier}) was not found.` : `${entity} was not found.`,
      'NOT_FOUND'
    );
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'You must be authenticated to perform this action.') {
    super(message, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'You do not have permission to perform this action.') {
    super(message, 'FORBIDDEN');
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
  }
}
