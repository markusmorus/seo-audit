#!/usr/bin/env python3
"""
SEO & Accessibility Auditor – versione unificata
Avvia: python server.py
Apri: http://localhost:5000
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import subprocess
import json
import os
import sys
import traceback

app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)

# ------------------ Servire la pagina principale ------------------
@app.route('/')
def index():
    """Restituisce index.html dalla cartella static/"""
    return send_from_directory('static', 'index.html')

# ------------------ API per l'analisi ------------------
@app.route('/analyze')
def analyze():
    try:
        url = request.args.get('url', '')
        analysis_type = request.args.get('type', 'seo')

        if not url or not url.startswith('http'):
            return jsonify({'error': 'URL non valido'}), 400

        script_path = os.path.join(
            os.path.dirname(os.path.abspath(__file__)),
            'analyzer',
            'analyzer.py'
        )

        if not os.path.exists(script_path):
            return jsonify({'error': f'analyzer.py non trovato: {script_path}'}), 500

        print(f"🔍 Analisi di: {url} (tipo: {analysis_type})")

        result = subprocess.run(
            [sys.executable, script_path, url, analysis_type],
            capture_output=True,
            text=True,
            timeout=60,
            cwd=os.path.dirname(os.path.abspath(__file__))
        )

        print(f"Return code: {result.returncode}")

        if result.stderr:
            print(f"STDERR: {result.stderr[:500]}")

        if result.returncode != 0:
            return jsonify({
                'error': "Errore nell'esecuzione dello script Python",
                'stderr': result.stderr[:1000] if result.stderr else 'Nessun errore',
                'stdout': result.stdout[:500] if result.stdout else 'Nessun output',
                'return_code': result.returncode
            }), 500

        if not result.stdout or not result.stdout.strip():
            return jsonify({
                'error': 'Output vuoto dallo script Python',
                'stderr': result.stderr[:500] if result.stderr else ''
            }), 500

        try:
            data = json.loads(result.stdout)
        except json.JSONDecodeError as e:
            return jsonify({
                'error': f'Errore parsing JSON: {str(e)}',
                'raw_output_first_500': result.stdout[:500]
            }), 500

        if 'details' not in data:
            data['details'] = {}

        return jsonify(data)

    except subprocess.TimeoutExpired:
        return jsonify({
            'error': 'Timeout: analisi troppo lunga (max 60 secondi).'
        }), 504
    except Exception as e:
        print(f"ERRORE: {traceback.format_exc()}")
        return jsonify({
            'error': str(e),
            'traceback': traceback.format_exc()[:1000]
        }), 500

# ------------------ Avvio ------------------
if __name__ == '__main__':
    print("🚀 Server avviato su http://localhost:5000")
    print("📋 Log degli errori visibili in questa finestra")
    # host='0.0.0.0' per accettare connessioni da altri dispositivi in LAN
    app.run(host='0.0.0.0', port=5000, debug=True)