class AnomalyService:
    def analyze_cost(self, sanctioned_amount, expenditure):
        if sanctioned_amount <= 0:
            return {"deviation_percentage": None, "risk": "UNKNOWN", "score": 0.0}

        deviation = ((expenditure - sanctioned_amount) / sanctioned_amount) * 100
        positive_deviation = max(deviation, 0)
        score = min(positive_deviation * 3, 100)
        risk = "HIGH" if deviation >= 20 else "MEDIUM" if deviation >= 10 else "NORMAL"
        return {
            "deviation_percentage": round(deviation, 2),
            "risk": risk,
            "score": round(score, 2),
        }

    def analyze_delay(self, delay_probability):
        probability = max(0.0, min(float(delay_probability), 1.0))
        score = probability * 100
        risk = "HIGH" if probability >= 0.7 else "MEDIUM" if probability >= 0.4 else "LOW"
        return {
            "delay_probability": round(probability, 3),
            "risk": risk,
            "score": round(score, 2),
        }

    def detect_duplicate_work(self, similarity_score):
        similarity = float(similarity_score)
        if similarity > 1:
            similarity = similarity / 100
        similarity = max(0.0, min(similarity, 1.0))
        score = similarity * 100
        return {
            "duplicate_probability": round(similarity, 3),
            "flag": similarity >= 0.75,
            "risk": "HIGH" if similarity >= 0.85 else "MEDIUM" if similarity >= 0.65 else "LOW",
            "score": round(score, 2),
        }
