# Veraltet: die Startseiten aller Sprachen baut jetzt tools/i18n/landing.py (en es it pt ru zh).
import subprocess, sys, os
sys.exit(subprocess.call([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'landing.py'), 'en']))
