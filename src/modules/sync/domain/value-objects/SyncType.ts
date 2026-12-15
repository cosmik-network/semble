import { Result, ok, err } from 'src/shared/core/Result';

export enum SyncTypeEnum {
  ACCOUNT = 'account',
  ANNOTATIONS = 'annotations',
}

export class SyncType {
  private constructor(private readonly _value: SyncTypeEnum) {}

  get value(): SyncTypeEnum {
    return this._value;
  }

  public static create(type: string): Result<SyncType> {
    if (!Object.values(SyncTypeEnum).includes(type as SyncTypeEnum)) {
      return err(
        new Error(
          `Invalid sync type: ${type}. Must be one of: ${Object.values(SyncTypeEnum).join(', ')}`,
        ),
      );
    }
    return ok(new SyncType(type as SyncTypeEnum));
  }

  public static account(): SyncType {
    return new SyncType(SyncTypeEnum.ACCOUNT);
  }

  public static annotations(): SyncType {
    return new SyncType(SyncTypeEnum.ANNOTATIONS);
  }

  public equals(other: SyncType): boolean {
    return this._value === other._value;
  }
}
