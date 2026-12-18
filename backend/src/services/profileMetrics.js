function activityFactor(sessionsPerWeek) {
  if (sessionsPerWeek <= 2) return 1.375;
  if (sessionsPerWeek <= 5) return 1.55;
  return 1.725;
}

function calculateProfileMetrics(profile) {
  const { age, sex, heightCm, currentWeightKg, targetWeightKg, sessionsPerWeek } = profile;
  const bmi = currentWeightKg / (heightCm / 100) ** 2;
  const sexOffset = { male: 5, female: -161 }[sex];
  const bmr = sexOffset === undefined ? null : 10 * currentWeightKg + 6.25 * heightCm - 5 * age + sexOffset;
  const factor = activityFactor(sessionsPerWeek);

  // Kịch bản tuyến tính để tham khảo. Khối lượng thay đổi ở đây là cân nặng.
  const difference = Math.round(Math.abs(targetWeightKg - currentWeightKg) * 100) / 100;
  const rateMinKgPerWeek = 0.25;
  const rateMaxKgPerWeek = 0.5;

  return {
    bmi: Math.round(bmi * 10) / 10,
    bmr: bmr === null ? null : Math.round(bmr),
    tdee: bmr === null ? null : Math.round(bmr * factor),
    activityFactor: bmr === null ? null : factor,
    weightTimeline: {
      minWeeks: Math.ceil(difference / rateMaxKgPerWeek),
      maxWeeks: Math.ceil(difference / rateMinKgPerWeek),
      rateMinKgPerWeek,
      rateMaxKgPerWeek,
    },
  };
}

module.exports = { calculateProfileMetrics };
