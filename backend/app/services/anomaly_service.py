class AnomalyService:
    def analyze_cost(self, sanctioned_amount, expenditure):
        if sanctioned_amount == 0:
            return {'risk':'UNKNOWN'}

        deviation = ((expenditure - sanctioned_amount) / sanctioned_amount) * 100
        return {
            'deviation_percentage': round(deviation, 2),
            'risk': 'HIGH' if deviation > 30 else 'NORMAL'
        }

    def detect_duplicate_work(self, similarity_score):
        return {
            'duplicate_probability': similarity_score,
            'flag': similarity_score > 85
        }
