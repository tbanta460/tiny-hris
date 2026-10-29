import common from './pools/CommonPool.json';
import rules from './pools/RulesPool.json';
import questPool from './pools/QuestPool.json';
import payrollPool from './pools/PayrollComponentPool.json';
import { DotNetRandom, createSeed, clamp } from './random';
import {
  AttendanceReviewStatus, AttendanceStatus, EmployeeRole, EmployeeStatus,
  GenderType, MaritalStatus, PayrollComponentType, QuestCategory,
  QuestEvaluationTrigger, QuestRuleCode, QuestStatus, QuestType,
  type AttendanceRecord, type ClientContract, type CompanyOffering, type ContractEmployee,
  type ContractQuest, type NewEntity, type PayrollComponent, type Player,
} from '../game/models';

function parseEnum<T extends Record<string, string | number>>(values: T, key: string): number {
  const value = values[key];
  if (typeof value !== 'number') throw new Error(`Unknown enum member: ${key}`);
  return value;
}
const midnight = (date: string | Date) => new Date(new Date(date).toISOString().slice(0, 10) + 'T00:00:00.000Z');
function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString();
}
const sequence = (prefix: string, index: number) => `${prefix}-${String(index + 1).padStart(3, '0')}`;

export function generateOfferings(player: Player, count = 3, now = new Date()): NewEntity<CompanyOffering>[] {
  const periodSeed = createSeed(player.worldSeed, player.currentDay, player.currentMonth, player.currentYear, 'company-offerings');
  return Array.from({ length: count }, (_, index) => {
    const seed = createSeed(periodSeed, index);
    const random = new DotNetRandom(seed);
    const companyName = `${random.pick(common.prefix)} ${random.pick(common.suffix)}`;
    const industry = random.pick(common.industries);
    const contractTitle = random.pick(common.contractTitle);
    const contractDescription = random.pick(common.descriptionContractTitle);
    const difficulty = random.range(1, 5);
    const durationDays = random.range(20, 30);
    const estimatedEmployeeCount = random.range(4 + difficulty, 8 + difficulty * 2);
    const estimatedReward = random.range(2500, 5000) * difficulty;
    return {
      playerId: player.id, companyId: `CMP-${Math.abs(seed).toString(16).toUpperCase()}`,
      offeringId: `OFF-${player.id}-${player.currentYear}${String(player.currentMonth).padStart(2, '0')}${String(player.currentDay).padStart(2, '0')}-${index + 1}`,
      companyName, industry, contractTitle, contractDescription, difficulty, tier: clamp(difficulty, 1, 5),
      durationDays, estimatedEmployeeCount, estimatedReward, generationSeed: seed,
      offerDay: player.currentDay, offerMonth: player.currentMonth, offerYear: player.currentYear,
      isAccepted: false, isExpired: false, createdAt: now.toISOString(),
    };
  });
}

export function generateEmployees(contract: ClientContract, offering: CompanyOffering, now = new Date()): NewEntity<ContractEmployee>[] {
  const rule = rules.employeeRules;
  const seed = createSeed(offering.generationSeed, offering.id, 'contract-employees');
  return Array.from({ length: offering.estimatedEmployeeCount }, (_, index) => {
    const random = new DotNetRandom(createSeed(seed, index));
    const skillRule = random.pick(rule.skills);
    const profile = random.weighted(rule.personalityProfiles, (item) => item.weight);
    const skill = parseEnum(EmployeeRole, skillRule.skill);
    const gender = parseEnum(GenderType, random.weighted(rule.genderPool, (item) => item.weight).gender);
    const maritalStatus = parseEnum(MaritalStatus, random.weighted(rule.maritalStatusPool, (item) => item.weight).maritalStatus);
    const employeeStatus = parseEnum(EmployeeStatus, random.weighted(rule.statusPool, (item) => item.weight).status);
    const firstName = random.pick(common.firstName);
    const lastName = random.pick(common.lastName);
    const city = random.pick(common.city);
    const country = random.pick(common.country);
    const basePay = random.range(skillRule.basePay.min, skillRule.basePay.max);
    const stat = (key: keyof typeof profile.statModifier) => clamp(
      random.range(skillRule[key].min, skillRule[key].max) + profile.statModifier[key],
      rule.statClamp.min, rule.statClamp.max,
    );
    // Evaluation order matters: every stat consumes one RNG sample, just like C#.
    const skillScore = stat('skillScore'); const discipline = stat('discipline');
    const energy = stat('energy'); const loyalty = stat('loyalty'); const trust = stat('trust');
    const resentment = stat('resentment'); const workLoad = stat('workLoad'); const attendanceRisk = stat('attendanceRisk');
    const positive = Math.trunc((energy + loyalty + trust) / 3);
    const negative = Math.trunc((resentment + workLoad + attendanceRisk) / 3);
    const moodRule = rule.derivedRules.mood;
    const mood = clamp(moodRule.base + Math.trunc((positive - 50) / 2) - Math.trunc((negative - 50) / 2), moodRule.min, moodRule.max);
    const phoneNumber = random.pick(common.phonenumber);
    const age = random.range(rule.dateOfBirthRules.minAge, rule.dateOfBirthRules.maxAge);
    const dayOffset = random.range(0, 364);
    const birth = midnight(now);
    // DateTime.AddYears clamps leap day to February 28.
    const month = birth.getUTCMonth();
    birth.setUTCFullYear(birth.getUTCFullYear() - age);
    if (birth.getUTCMonth() !== month) birth.setUTCDate(0);
    const dateOfBirth = addDays(birth, -dayOffset);
    const address = random.pick(common.address);
    const idCardNumber = random.pick(common.idcardNumber);
    const daysBefore = random.range(rule.joinDateRules.minDaysBeforeContract, rule.joinDateRules.maxDaysBeforeContract);
    return {
      clientContractId: contract.id, employeeId: sequence(`EMP-${contract.contractId}`, index),
      fullName: `${firstName} ${lastName}`, phoneNumber,
      email: `${firstName}.${lastName}.${String(index + 1).padStart(3, '0')}@${offering.companyId.replace(/^CMP-/i, '')}.tinyhris.test`.toLowerCase(),
      dateOfBirth, address, city, country, idCardNumber, maritalStatus, gender, basePay, mood, skill,
      skillScore, discipline, energy, loyalty, trust, resentment, workLoad, attendanceRisk, employeeStatus,
      joinDate: addDays(midnight(contract.startAt), -daysBefore), createdAt: now.toISOString(),
    };
  });
}

export function generateQuests(contract: ClientContract, offering: CompanyOffering, employees: readonly unknown[]): NewEntity<ContractQuest>[] {
  const random = new DotNetRandom(createSeed(offering.generationSeed, offering.id, 'contract-quests'));
  const eligible = questPool.questTemplates.filter((item) => offering.difficulty >= item.MinDifficulty && offering.difficulty <= item.MaxDifficulty);
  const selected: typeof eligible = [];
  const add = (type: string, count: number) => {
    const candidates = eligible.filter((item) => item.QuestType === type && !selected.some((old) => old.TemplateId === item.TemplateId));
    for (let i = 0; i < count && candidates.length; i++) {
      const picked = random.weighted(candidates, (item) => item.Weight);
      selected.push(picked);
      candidates.splice(candidates.indexOf(picked), 1);
    }
  };
  add('Main', 2);
  if (random.nextDouble() <= 0.75) add('Side', 1);
  if (employees.length && random.nextDouble() <= 0.5) add('EmployeeRequest', 1);
  return selected.map((template, index) => {
    const targetValue = random.range(template.TargetValueMin, template.TargetValueMax);
    const cashReward = random.range(template.CashRewardMin, template.CashRewardMax);
    const tokens = (text: string) => text.replaceAll('{companyName}', offering.companyName).replaceAll('{industry}', offering.industry).replaceAll('{target}', String(targetValue));
    return {
      clientContractId: contract.id, questId: sequence(`QST-${contract.contractId}`, index),
      questCategory: parseEnum(QuestCategory, template.QuestCategory), questType: parseEnum(QuestType, template.QuestType),
      questStatus: QuestStatus.InProgress, ruleCode: parseEnum(QuestRuleCode, template.RuleCode),
      evaluationTrigger: template.EvaluationTriggers.length ? parseEnum(QuestEvaluationTrigger, template.EvaluationTriggers[0]) : QuestEvaluationTrigger.Manual,
      title: tokens(template.TitleTemplate), description: tokens(template.DescriptionTemplate), targetValue, currentValue: 0,
      rulePayloadJson: JSON.stringify(template.RulePayload ?? {}), progressPayloadJson: '{}', cashReward,
      isRequired: template.IsRequiredDefault || random.nextDouble() <= template.RequiredChance,
      completedAt: null, failedAt: null, skippedAt: null,
    };
  });
}

export function generatePayrollComponents(contract: ClientContract, offering: CompanyOffering, quests: readonly Pick<ContractQuest, 'questCategory' | 'ruleCode'>[]): NewEntity<PayrollComponent>[] {
  const hasPayroll = quests.some((quest) => quest.questCategory === QuestCategory.Payroll || quest.ruleCode === QuestRuleCode.CreatePayrollComponent || quest.ruleCode === QuestRuleCode.CreatePayrollComponentIfAttendanceStatusExists);
  if (!hasPayroll) return [];
  const random = new DotNetRandom(createSeed(offering.generationSeed, offering.id, 'payroll-components'));
  const selected: typeof payrollPool.components = [];
  const add = (type: string) => {
    const candidates = payrollPool.components.filter((item) => item.type === type && !selected.some((old) => old.componentId === item.componentId));
    if (candidates.length) selected.push(random.pick(candidates));
  };
  add('Additional'); add('Deduction');
  if (random.nextDouble() <= 0.35) add('Seasonal');
  return selected.map((template, index) => ({
    clientContractId: contract.id, componentId: sequence(`PAY-${contract.contractId}`, index),
    payrollName: template.name, payrollType: parseEnum(PayrollComponentType, template.type),
    amount: random.range(template.minAmount, template.maxAmount), isRequired: true, isActive: true,
  }));
}

export function generateAttendance(contract: ClientContract, employees: readonly ContractEmployee[], day: number, now = new Date()): NewEntity<AttendanceRecord>[] {
  if (!Number.isInteger(day) || day <= 0) throw new Error('Contract day must be greater than zero.');
  const random = new DotNetRandom(createSeed(contract.contractId, day, 'attendance'));
  const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00`;
  return employees.map((employee) => {
    const absenceChance = clamp(Math.trunc(employee.attendanceRisk / 6), 2, 20);
    const lateChance = clamp(Math.trunc(employee.attendanceRisk / 2), 5, 55);
    const earlyChance = clamp(Math.trunc((employee.workLoad + employee.resentment - employee.discipline) / 5), 0, 35);
    const roll = random.next(1, 101);
    let status = AttendanceStatus.Present;
    let clockIn: string | null = '09:00:00'; let clockOut: string | null = '17:00:00';
    let lateMinutes = 0; let earlyLeaveMinutes = 0;
    if (roll <= absenceChance) {
      status = AttendanceStatus.Absent; clockIn = null; clockOut = null;
    } else if (roll <= absenceChance + lateChance) {
      status = AttendanceStatus.Late; lateMinutes = random.range(5, 90); clockIn = time(540 + lateMinutes);
    } else if (random.next(1, 101) <= earlyChance) {
      status = AttendanceStatus.EarlyLeave; earlyLeaveMinutes = random.range(10, 90); clockOut = time(1020 - earlyLeaveMinutes);
    }
    return {
      clientContractId: contract.id, contractEmployeeId: employee.id, contractDay: day,
      attendanceDate: addDays(midnight(contract.startAt), day - 1), scheduledStartTime: '09:00:00', scheduledEndTime: '17:00:00',
      clockInTime: clockIn, clockOutTime: clockOut, status, lateMinutes, earlyLeaveMinutes,
      reviewStatus: AttendanceReviewStatus.NotReviewed, notes: '', createdAt: now.toISOString(),
    };
  });
}
