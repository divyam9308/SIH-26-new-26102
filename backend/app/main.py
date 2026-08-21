from fastapi import FastAPI

app = FastAPI(title='MPLADS AI Guardian')

@app.get('/')
def health():
    return {'status':'running','project':'SIH260102'}
