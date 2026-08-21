def calculate_risk(cost_score, delay_score, duplicate_score, compliance_score):
    score = (
        cost_score * 0.3 +
        delay_score * 0.3 +
        duplicate_score * 0.25 +
        compliance_score * 0.15
    )
    return {
        'risk_score': round(score,2),
        'risk_level': 'HIGH' if score >= 70 else 'MEDIUM' if score >= 40 else 'LOW'
    }
