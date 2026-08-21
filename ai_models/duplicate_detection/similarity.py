from sklearn.metrics.pairwise import cosine_similarity


def find_duplicate_embeddings(existing_embeddings, new_embedding, threshold=0.9):
    scores = cosine_similarity([new_embedding], existing_embeddings)[0]
    matches = [float(s) for s in scores if s >= threshold]
    return {'duplicate': len(matches)>0, 'max_similarity': max(scores) if len(scores) else 0}
