def calculate_risk(cost_score, delay_score, duplicate_score, compliance_score):
    score = (cost_score*0.3 + delay_score*0.3 + duplicate_score*0.25 + compliance_score*0.15)
    if score >= 70:
        level = 'HIGH'
    elif score >= 40:
        level = 'MEDIUM'
    else:
        level = 'LOW'
    return {'risk_score': round(score,2), 'risk_level': level}
