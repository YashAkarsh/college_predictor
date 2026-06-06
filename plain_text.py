import json
import os
import shutil

def main():
    colleges_data_dir = "Colleges_data"
    print(f"Cleaning and recreating {colleges_data_dir} directory...")
    if os.path.exists(colleges_data_dir):
        for item in os.listdir(colleges_data_dir):
            item_path = os.path.join(colleges_data_dir, item)
            try:
                if os.path.isfile(item_path) or os.path.islink(item_path):
                    os.unlink(item_path)
                elif os.path.isdir(item_path):
                    shutil.rmtree(item_path)
            except Exception as e:
                print(f"Failed to delete {item_path}: {e}")
    else:
        os.makedirs(colleges_data_dir, exist_ok=True)


    folders = [
        "structured_json/iit",
        "structured_json/i3t",
        "structured_json/nit"
    ]

    index = 1
    for folder in folders:
        print(f"\nProcessing folder: {folder}")
        if not os.path.exists(folder):
            print(f"⚠️ Warning: Folder {folder} does not exist!")
            continue
        
        files = sorted([f for f in os.listdir(folder) if f.endswith(".json")])
        for file in files:
            file_path = os.path.join(folder, file)
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)

            college_name = data['college_name']
            file_name = file.replace('.json', '')
            nirf = data.get('nirf_engineering_rank')
            overall_avg_ctc = data.get('overall_average_ctc_lpa')
            overall_median_ctc = data.get('overall_median_ctc_lpa')
            overall_placement_percentage = data.get('overall_placement_percentage')
            sport_facilities = data.get('sports_infrastructure') or []
            student_clubs = data.get('student_clubs') or []
            incubation_center = data.get('incubation_center_name')
            startups = data.get('notable_startups') or []

            final_txt = f"{college_name} is ranked {nirf} in NIRF Engineering Rankings\n"
            final_txt += "The institute has:\n"
            final_txt += f"- overall_avg_ctc : {overall_avg_ctc}\n"
            final_txt += f"- overall_median_ctc : {overall_median_ctc}\n"
            final_txt += f"- overall_placement_percentage : {overall_placement_percentage}\n"
            final_txt += f"Incubation_center : {incubation_center}\n\n"
            
            final_txt += "Sports Facilities : \n"
            for sport in sport_facilities:
                final_txt += f"- {sport}\n"
                
            final_txt += "\nStudent_clubs : \n"
            for club in student_clubs:
                final_txt += f"- {club}\n"
                
            final_txt += "\nStartups : \n"
            for startup in startups:
                final_txt += f"- {startup}\n"
            
            final_txt += "\n" + ("-"*100) + "\n\n"

            college_folder_name = f"{index}_{file_name}"
            target_dir = os.path.join(colleges_data_dir, college_folder_name)
            os.makedirs(target_dir, exist_ok=True)

            for branch in data.get('branches', []):
                branch_name = branch['branch_name']
                avg_ctc = branch.get('average_ctc_lpa')
                median_ctc = branch.get('median_ctc_lpa')
                placement_percentage = branch.get('placement_percentage')
                core_subjects = branch.get("core_subjects", [])

                txt = f"College: {college_name}\n"
                txt += f"Branch: {branch_name}\n"
                if avg_ctc:
                    txt += f"Average CTC: {avg_ctc} LPA\n"
                if median_ctc:
                    txt += f"Median CTC: {median_ctc} LPA\n"
                if placement_percentage:
                    txt += f"Placement Percentage: {placement_percentage}%\n"
                if core_subjects:
                    txt += "Core Subjects: " + ", ".join(core_subjects) + "\n"

                clean_branch_name = branch_name.replace(' ', '_').replace('/', '__')
                branch_file_path = os.path.join(target_dir, f"{clean_branch_name}.txt")

                with open(branch_file_path, "w", encoding="utf-8") as bf:
                    bf.write(txt)

            print(f"[{index}] Created text descriptions for: {college_name}")
            index += 1
            
    print("\nFinished generating all plain text descriptions!")

if __name__ == "__main__":
    main()
