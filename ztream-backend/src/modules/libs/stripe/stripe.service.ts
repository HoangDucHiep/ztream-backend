import { Inject, Injectable } from '@nestjs/common';
import { StripeOptionsSymbol, TypeStripeOptions } from './types/stripe.types';
import Stripe from 'stripe';

@Injectable()
export class StripeService extends Stripe {
  public constructor(
    @Inject(StripeOptionsSymbol) private readonly options: TypeStripeOptions,
  ) {
    super(options.apiKey, options.config);
  }
}
