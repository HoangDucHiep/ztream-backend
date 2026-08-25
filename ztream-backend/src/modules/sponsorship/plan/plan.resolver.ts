import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { PlanService } from './plan.service';
import { Authorization } from '@/src/shared/decorators/auth.decorator';
import { Authorized } from '@/src/shared/decorators/authorized.decorator';
import { PlanModel } from './models/plan.model';
import { User } from '@/prisma/generated';
import { CreatePlanInput } from './inputs/create-plan.inputs';

@Resolver('Plan')
export class PlanResolver {
  constructor(private readonly planService: PlanService) {}

  @Authorization()
  @Query(() => [PlanModel], { name: 'findMySponsorshipPlans' })
  public async findMyPlans(@Authorized() user: User) {
    return this.planService.findMyPlans(user);
  }

  @Authorization()
  @Mutation(() => Boolean, { name: 'createSponsorshipPlan' })
  public async create(
    @Authorized() user: User,
    @Args('data') input: CreatePlanInput,
  ) {
    return this.planService.create(user, input);
  }

  @Authorization()
  @Mutation(() => Boolean, { name: 'removeSponsorshipPlan' })
  public async remove(@Args('planId') planId: string) {
    return this.planService.remove(planId);
  }
}
